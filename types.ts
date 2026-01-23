export enum ServiceType {
  DOUBLAGE = 'Doublage / Voix-off',
  PODCAST = 'Enregistrement Podcast',
  POST_PROD = 'Post-production Audio',
  LOCATION = 'Location Studio',
  CONSULTATION = 'Consultation'
}

export interface Service {
  id: string;
  title: string;
  description: string;
  pricePerHour: number; // in CFA
  minDuration: number; // in hours
  iconName: string;
  requiresEngineer: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: 'admin' | 'client';
  phone?: string;
  company?: string;
  address?: string;
  city?: string;
  country?: string;
  createdAt: any;
}

export interface Booking {
  id: string;
  serviceId: string;
  serviceName: string;
  userId: string;
  date: string;
  time: string;
  duration: number;
  totalPrice: number;
  depositAmount: number; 
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  company?: string;
  projectType?: string;
  notes?: string;
  address?: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  paymentStatus: 'pending' | 'paid_deposit' | 'paid_full';
  createdAt: any;
}

export interface Notification {
  id: string;
  message: string;
  type: 'new_booking' | 'status_change';
  isRead: boolean;
  createdAt: any; 
  bookingId?: string;
}