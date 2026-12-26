import { ValidationDomainError } from '../../../shared/domain/errors/domain.error';

export interface CustomerProps {
  id: string;
  name: string;
  taxId: string;
  email: string;
  address: string;
  phone: string;
  createdAt: Date;
  updatedAt: Date;
}

const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class Customer {
  private constructor(private props: CustomerProps) {}

  static create(params: Omit<CustomerProps, 'createdAt' | 'updatedAt'>): Customer {
    const now = new Date();
    const customer = new Customer({
      ...params,
      name: params.name.trim(),
      taxId: params.taxId.trim(),
      email: params.email.trim().toLowerCase(),
      address: params.address.trim(),
      phone: params.phone.trim(),
      createdAt: now,
      updatedAt: now,
    });
    customer.assertInvariants();
    return customer;
  }

  static reconstitute(props: CustomerProps): Customer {
    return new Customer({ ...props });
  }

  update(params: Partial<Pick<CustomerProps, 'name' | 'taxId' | 'email' | 'address' | 'phone'>>): void {
    if (params.name !== undefined) this.props.name = params.name.trim();
    if (params.taxId !== undefined) this.props.taxId = params.taxId.trim();
    if (params.email !== undefined) this.props.email = params.email.trim().toLowerCase();
    if (params.address !== undefined) this.props.address = params.address.trim();
    if (params.phone !== undefined) this.props.phone = params.phone.trim();
    this.props.updatedAt = new Date();
    this.assertInvariants();
  }

  private assertInvariants(): void {
    if (!this.props.name) {
      throw new ValidationDomainError('El nombre del cliente es obligatorio.');
    }
    if (!this.props.taxId) {
      throw new ValidationDomainError('La identificación fiscal del cliente es obligatoria.');
    }
    if (!BASIC_EMAIL_REGEX.test(this.props.email)) {
      throw new ValidationDomainError('El correo electrónico del cliente no es válido.');
    }
    if (!this.props.address) {
      throw new ValidationDomainError('La dirección del cliente es obligatoria.');
    }
    if (!this.props.phone) {
      throw new ValidationDomainError('El teléfono del cliente es obligatorio.');
    }
  }

  get id(): string {
    return this.props.id;
  }
  get name(): string {
    return this.props.name;
  }
  get taxId(): string {
    return this.props.taxId;
  }
  get email(): string {
    return this.props.email;
  }
  get address(): string {
    return this.props.address;
  }
  get phone(): string {
    return this.props.phone;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  toSnapshot(): CustomerProps {
    return { ...this.props };
  }
}
