export interface Tenant {
  id: string;
  user_id: string;
  slug: string;
  full_name: string;
  title: string;
  company: string;
  bio: string;
  photo_path: string;
  logo_path: string;
  is_passcode_protected: boolean;
  passcode: string;
  plan: 'free' | 'paid';
  stripe_customer_id: string;
  subscription_status: string;
  subscription_expires_at: string | null;
  max_categories: number;
  max_certifications: number;
  is_active: boolean;
  is_grandfathered: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  tenant_id: string;
  name: string;
  sort_order: number;
  created_at: string;
}

export interface Issuer {
  id: string;
  tenant_id: string;
  name: string;
  created_at: string;
}

export interface Certification {
  id: string;
  tenant_id: string;
  name: string;
  issuer_id: string | null;
  issue_date: string | null;
  expiration_date: string | null;
  description: string;
  photo_path: string;
  photo_back_path: string;
  pdf_path: string;
  is_public: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  // Joined fields
  issuer_name?: string;
  categories?: Category[];
}

export interface CertificationCategory {
  certification_id: string;
  category_id: string;
}

export interface PublicTenant {
  id: string;
  slug: string;
  full_name: string;
  title: string;
  company: string;
  bio: string;
  photo_path: string;
  logo_path: string;
  is_passcode_protected: boolean;
}

export interface PublicCertification {
  cert_id: string;
  cert_name: string;
  issuer_name: string;
  issue_date: string | null;
  expiration_date: string | null;
  description: string;
  photo_path: string;
  photo_back_path: string;
  pdf_path: string;
  category_id: string;
  category_name: string;
  category_sort: number;
  cert_sort: number;
}

export interface SiteSettings {
  payments_enabled: boolean;
  payments_enabled_at: string | null;
}

export interface Admin {
  user_id: string;
  email: string;
  created_at: string;
}
