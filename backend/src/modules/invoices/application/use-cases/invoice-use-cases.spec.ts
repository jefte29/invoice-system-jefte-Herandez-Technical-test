import { InvoiceLine } from '../../domain/value-objects/invoice-line.vo';
import { Invoice } from '../../domain/entities/invoice.entity';
import { Customer } from '../../../customers/domain/customer.entity';
import { Product } from '../../../products/domain/product.entity';
import { InvoiceStatus } from '../../domain/enums/invoice-status.enum';
import {
  InvalidInvoiceTransitionError,
  InvoiceNotEditableError,
} from '../../domain/errors/invoice.errors';
import { InvoiceNumber } from '../../domain/value-objects/invoice-number.vo';
import { IssueInvoicePort } from '../ports/issue-invoice.port';
import { CreateDraftInvoiceUseCase } from './create-draft-invoice.use-case';
import {
  InMemoryCustomerRepository,
  InMemoryInvoiceRepository,
  InMemoryProductRepository,
} from './in-memory-fakes';
import { IssueInvoiceUseCase } from './issue-invoice.use-case';
import { PayInvoiceUseCase } from './pay-invoice.use-case';
import { UpdateDraftInvoiceUseCase } from './update-draft-invoice.use-case';

describe('Invoice Use Cases (with in-memory fakes)', () => {
  let customersRepo: InMemoryCustomerRepository;
  let productsRepo: InMemoryProductRepository;
  let invoicesRepo: InMemoryInvoiceRepository;
  let customer: Customer;
  let product: Product;

  beforeEach(() => {
    customersRepo = new InMemoryCustomerRepository();
    productsRepo = new InMemoryProductRepository();
    invoicesRepo = new InMemoryInvoiceRepository();

    customer = Customer.create({
      id: '11111111-1111-4111-8111-111111111101',
      name: 'Cliente Demo',
      taxId: '155700123-2-2026',
      email: 'demo@example.com',
      address: 'Panamá',
      phone: '+507 300-0000',
    });
    product = Product.create({
      id: '22222222-2222-4222-8222-222222222201',
      code: 'SRV-01',
      name: 'Consultoría',
      description: 'Por hora',
      unitPrice: '85.00',
      taxRate: '7.00',
    });

    customersRepo.seed(customer);
    productsRepo.seed(product);
  });

  it('CreateDraftInvoiceUseCase calcula totales y permite override sin modificar el producto', async () => {
    const useCase = new CreateDraftInvoiceUseCase(invoicesRepo, customersRepo, productsRepo);

    const created = await useCase.execute({
      customerId: customer.id,
      issueDate: '2026-12-26',
      dueDate: '2027-01-25',
      lines: [
        { productId: product.id, quantity: '2.000', unitPrice: '100.00', taxRate: '10.00' },
      ],
    });

    expect(created.status).toBe(InvoiceStatus.BORRADOR);
    expect(created.subtotal.toString()).toBe('200.00');
    expect(created.taxTotal.toString()).toBe('20.00');
    expect(created.total.toString()).toBe('220.00');
    expect(invoicesRepo.store.size).toBe(1);
    // El catálogo maestro permanece intacto
    const catalogProduct = await productsRepo.findById(product.id);
    expect(catalogProduct?.unitPrice.toString()).toBe('85.00');
    expect(catalogProduct?.taxRate.toString()).toBe('7.00');
  });

  it('CreateDraftInvoiceUseCase falla si el cliente o producto no existe', async () => {
    const useCase = new CreateDraftInvoiceUseCase(invoicesRepo, customersRepo, productsRepo);

    await expect(
      useCase.execute({
        customerId: 'missing-customer',
        issueDate: '2026-12-26',
        dueDate: '2027-01-25',
        lines: [{ productId: product.id, quantity: '1' }],
      }),
    ).rejects.toMatchObject({
      code: 'CUSTOMER_NOT_FOUND',
      message: 'El cliente seleccionado no se encuentra registrado.',
    });

    await expect(
      useCase.execute({
        customerId: customer.id,
        issueDate: '2026-12-26',
        dueDate: '2027-01-25',
        lines: [{ productId: 'missing-product', quantity: '1' }],
      }),
    ).rejects.toMatchObject({
      code: 'PRODUCT_NOT_FOUND',
      message: 'Uno de los productos seleccionados no se encuentra registrado.',
    });
  });

  it('UpdateDraftInvoiceUseCase actualiza un borrador y rechaza editar una emitida', async () => {
    const createUseCase = new CreateDraftInvoiceUseCase(invoicesRepo, customersRepo, productsRepo);
    const updateUseCase = new UpdateDraftInvoiceUseCase(invoicesRepo, customersRepo, productsRepo);

    const draft = await createUseCase.execute({
      customerId: customer.id,
      issueDate: '2026-12-26',
      dueDate: '2027-01-25',
      lines: [{ productId: product.id, quantity: '1' }],
    });

    const updated = await updateUseCase.execute({
      id: draft.id,
      lines: [{ productId: product.id, quantity: '2.500' }],
    });
    expect(updated.subtotal.toString()).toBe('212.50');
    expect(updated.taxTotal.toString()).toBe('14.88');
    expect(updated.total.toString()).toBe('227.38');

    updated.issue(InvoiceNumber.fromParts(2026, 1), new Date('2026-12-26T18:00:00.000Z'));
    await invoicesRepo.update(updated);

    await expect(
      updateUseCase.execute({
        id: draft.id,
        dueDate: '2027-02-01',
      }),
    ).rejects.toThrow(InvoiceNotEditableError);
  });

  it('IssueInvoiceUseCase delega al puerto atómico y propaga conflicto', async () => {
    const createUseCase = new CreateDraftInvoiceUseCase(invoicesRepo, customersRepo, productsRepo);
    const draft = await createUseCase.execute({
      customerId: customer.id,
      issueDate: '2026-12-26',
      dueDate: '2027-01-25',
      lines: [{ productId: product.id, quantity: '1' }],
    });

    const issuePort: IssueInvoicePort = {
      issueDraftWithNextNumber: async (id: string, now?: Date) => {
        const inv = await invoicesRepo.findById(id);
        if (!inv) throw new Error('missing');
        inv.issue(InvoiceNumber.fromParts(2026, 7), now);
        return invoicesRepo.update(inv);
      },
    };

    const issueUseCase = new IssueInvoiceUseCase(issuePort);
    const now = new Date('2026-12-26T18:00:00.000Z');
    const issued = await issueUseCase.execute(draft.id, now);

    expect(issued.status).toBe(InvoiceStatus.EMITIDA);
    expect(issued.number?.format()).toBe('INV-2026-000007');

    await expect(issueUseCase.execute(draft.id, now)).rejects.toThrow(
      InvalidInvoiceTransitionError,
    );
  });

  it('PayInvoiceUseCase solo marca como PAGADA una factura EMITIDA', async () => {
    const createUseCase = new CreateDraftInvoiceUseCase(invoicesRepo, customersRepo, productsRepo);
    const payUseCase = new PayInvoiceUseCase(invoicesRepo);
    const draft = await createUseCase.execute({
      customerId: customer.id,
      issueDate: '2026-12-26',
      dueDate: '2027-01-25',
      lines: [{ productId: product.id, quantity: '1' }],
    });

    await expect(payUseCase.execute(draft.id)).rejects.toThrow(InvalidInvoiceTransitionError);

    draft.issue(InvoiceNumber.fromParts(2026, 3), new Date('2026-12-26T18:00:00.000Z'));
    await invoicesRepo.update(draft);

    const paid = await payUseCase.execute(draft.id);
    expect(paid.status).toBe(InvoiceStatus.PAGADA);
  });

  it('guarda cada cambio condicionado al estado con el que se leyó la factura', async () => {
    const repository = new InMemoryInvoiceRepository();
    const update = jest.spyOn(repository, 'update');
    const draft = Invoice.createDraft({
      id: 'factura-estado',
      customer: {
        customerId: 'cliente',
        customerNameSnapshot: 'Cliente',
        customerTaxIdSnapshot: 'RUC',
        customerAddressSnapshot: 'Panamá',
      },
      issueDate: '2026-01-10',
      dueDate: '2026-02-10',
      lines: [
        InvoiceLine.create({
          productId: 'producto',
          productCodeSnapshot: 'P',
          productNameSnapshot: 'Producto',
          descriptionSnapshot: null,
          quantity: '1',
          unitPrice: '10.00',
          taxRate: '7.00',
        }),
      ],
    });
    draft.issue(InvoiceNumber.fromParts(2026, 1), new Date('2026-01-10T15:00:00Z'));
    await repository.save(draft);

    await new PayInvoiceUseCase(repository).execute(draft.id);

    expect(update).toHaveBeenCalledWith(expect.anything(), InvoiceStatus.EMITIDA);
  });
});
