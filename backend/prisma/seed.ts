import { config } from 'dotenv';
import { PrismaClient, InvoiceStatus } from '@prisma/client';
import { isEmail } from 'class-validator';
import { resolve } from 'node:path';
import { ScryptPasswordHasher } from '../src/modules/auth/infrastructure/password/scrypt-password-hasher';

config({ path: resolve(__dirname, '../../.env') });
config();

const prisma = new PrismaClient();
const passwordHasher = new ScryptPasswordHasher();

const SEED_CUSTOMERS = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Davey Resource Group Panamá S.A.',
    taxId: '155700123-2-2026',
    email: 'facturacion@drgpanama.example',
    address: 'Ciudad del Saber, Edificio 230, Ancón, Panamá',
    phone: '+507 300-1000',
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'Servicios Ambientales del Istmo S.A.',
    taxId: '155700456-2-2026',
    email: 'cuentas@istmoambiental.example',
    address: 'Costa del Este, Torre Global, Piso 12, Panamá',
    phone: '+507 300-2000',
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    name: 'Hotel Bahía Verde S.A.',
    taxId: '155700789-2-2026',
    email: 'compras@bahiaverde.example',
    address: 'Avenida Balboa, Ciudad de Panamá',
    phone: '+507 300-3000',
  },
];

const SEED_PRODUCTS = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    code: 'SRV-CONS-01',
    name: 'Consultoría Técnica Forestal',
    description: 'Evaluación e inventario arbóreo por hora técnica',
    unitPrice: '85.00',
    taxRate: '7.00',
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    code: 'SRV-CAP-00',
    name: 'Capacitación Interna (0% ITBMS)',
    description: 'Taller operativo exento de cálculo ITBMS en MVP',
    unitPrice: '250.00',
    taxRate: '0.00',
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    code: 'SRV-HOSP-10',
    name: 'Servicio de Hospedaje Técnico',
    description: 'Alojamiento para cuadrilla de campo (tarifa ITBMS 10%)',
    unitPrice: '120.00',
    taxRate: '10.00',
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    code: 'PRD-ESP-15',
    name: 'Artículo Especial Gravado 15%',
    description: 'Producto de referencia para pruebas de tarifa ITBMS 15%',
    unitPrice: '40.00',
    taxRate: '15.00',
  },
];

const SEED_DRAFT_INVOICE_ID = '33333333-3333-4333-8333-333333333301';

async function main(): Promise<void> {
  const initialAdminEmail = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const initialAdminPassword = process.env.INITIAL_ADMIN_PASSWORD;
  if (!initialAdminEmail || !initialAdminPassword) {
    throw new Error(
      'Configura INITIAL_ADMIN_EMAIL e INITIAL_ADMIN_PASSWORD en .env antes de ejecutar el seed.',
    );
  }
  if (!isEmail(initialAdminEmail)) {
    throw new Error('INITIAL_ADMIN_EMAIL debe contener un correo válido.');
  }
  if (initialAdminPassword.length < 12 || initialAdminPassword.length > 128) {
    throw new Error('INITIAL_ADMIN_PASSWORD debe tener entre 12 y 128 caracteres.');
  }

  const passwordHash = await passwordHasher.hash(initialAdminPassword);
  await prisma.user.upsert({
    where: { email: initialAdminEmail },
    update: { passwordHash },
    create: { email: initialAdminEmail, passwordHash },
  });
  console.log(`Usuario inicial configurado: ${initialAdminEmail}`);

  // Los datos de ejemplo son solo para una base vacía: el contenedor ejecuta el seed en cada
  // arranque y no debe deshacer cambios ni recrear registros borrados
  const catalogSize = (await prisma.customer.count()) + (await prisma.product.count());
  if (catalogSize > 0) {
    console.log('La base ya tiene datos: no se cargan los datos de ejemplo.');
    return;
  }

  for (const customer of SEED_CUSTOMERS) {
    await prisma.customer.upsert({
      where: { taxId: customer.taxId },
      update: {
        name: customer.name,
        email: customer.email,
        address: customer.address,
        phone: customer.phone,
      },
      create: customer,
    });
  }

  for (const product of SEED_PRODUCTS) {
    await prisma.product.upsert({
      where: { code: product.code },
      update: {
        name: product.name,
        description: product.description,
        unitPrice: product.unitPrice,
        taxRate: product.taxRate,
      },
      create: product,
    });
  }

  const existingInvoice = await prisma.invoice.findUnique({
    where: { id: SEED_DRAFT_INVOICE_ID },
  });

  if (!existingInvoice) {
    const customer = SEED_CUSTOMERS[0];
    const p1 = SEED_PRODUCTS[0]; // 2.500 * 85.00 = 212.50; ITBMS 7% = 14.875 -> 14.88; total = 227.38
    const p2 = SEED_PRODUCTS[1]; // 1.000 * 250.00 = 250.00; ITBMS 0% = 0.00; total = 250.00

    await prisma.invoice.create({
      data: {
        id: SEED_DRAFT_INVOICE_ID,
        customerId: customer.id,
        number: null,
        status: InvoiceStatus.BORRADOR,
        issueDate: new Date('2026-12-26T00:00:00.000Z'),
        dueDate: new Date('2027-01-25T00:00:00.000Z'),
        customerNameSnapshot: customer.name,
        customerTaxIdSnapshot: customer.taxId,
        customerAddressSnapshot: customer.address,
        subtotal: '462.50',
        taxTotal: '14.88',
        total: '477.38',
        lines: {
          create: [
            {
              id: '44444444-4444-4444-8444-444444444401',
              position: 0,
              productId: p1.id,
              productCodeSnapshot: p1.code,
              productNameSnapshot: p1.name,
              descriptionSnapshot: p1.description,
              quantity: '2.500',
              unitPrice: '85.00',
              taxRate: '7.00',
              lineSubtotal: '212.50',
              lineTax: '14.88',
              lineTotal: '227.38',
            },
            {
              id: '44444444-4444-4444-8444-444444444402',
              position: 1,
              productId: p2.id,
              productCodeSnapshot: p2.code,
              productNameSnapshot: p2.name,
              descriptionSnapshot: p2.description,
              quantity: '1.000',
              unitPrice: '250.00',
              taxRate: '0.00',
              lineSubtotal: '250.00',
              lineTax: '0.00',
              lineTotal: '250.00',
            },
          ],
        },
      },
    });
  }

  console.log('Seed completado correctamente (usuario, clientes, productos y factura borrador de ejemplo).');
}

main()
  .catch((error: unknown) => {
    console.error('Error ejecutando seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
