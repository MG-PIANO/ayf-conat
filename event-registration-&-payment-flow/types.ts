
export enum PaymentStatus {
  PENDING = 'EN ATTENTE',
  VALIDATED = 'VALIDÉ',
  FAILED = 'ÉCHOUÉ',
  UNDER_REVIEW = 'EN ATTENTE DE REVUE'
}

export enum PaymentMethod {
  TRANSFER = 'Virement',
  ONLINE = 'En Ligne',
  PAYPAL = 'PayPal'
}

export enum ContributionType {
  INDIVIDUAL = 'Individuelle',
  NATIONAL = 'Nationale'
}

export interface PaymentRecord {
  id: string;
  name: string;
  email: string;
  amount: number;
  date: string;
  method: PaymentMethod;
  status: PaymentStatus;
  avatar?: string;
  reference?: string;
  proofUrl?: string;
  note?: string;
}

export interface RegistrationState {
  step: number;
  country: string;
  travelDoc: File | null;
  conciergeService: boolean;
  paymentMethod: PaymentMethod | null;
  paymentProof: File | null;
  contributionType: ContributionType;
}
