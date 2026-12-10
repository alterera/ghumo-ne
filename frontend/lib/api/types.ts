// Response shapes of api.ghumone.com/v1. Money is in paise (₹1 = 100).

export type ApiDeparture = {
  id: string;
  startDate: string;
  endDate: string;
  seatsTotal: number;
  seatsAvailable: number;
  pricePaise: number;
};

export type ApiTrip = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  type: "DAY" | "MULTI_DAY";
  durationDays: number;
  durationNights: number;
  difficulty: "EASY" | "MODERATE" | "CHALLENGING";
  groupSize: string;
  basePricePaise: number;
  fromPricePaise: number;
  startPoint: string;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  documents: string[];
  isFeatured: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  destinations: { slug: string; name: string }[];
  itinerary: { dayNumber: number; title: string; description: string; meals: string[]; stay: string | null }[];
  images: { url: string; alt: string }[];
  faqs: { question: string; answer: string }[];
  departures: ApiDeparture[];
  updatedAt: string;
};

export type ApiAdminDeparture = ApiDeparture & {
  seatsBooked: number;
  priceOverridePaise: number | null;
  status: "SCHEDULED" | "CANCELLED" | "COMPLETED";
};

export type ApiAdminTrip = Omit<ApiTrip, "departures" | "fromPricePaise"> & {
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  publishedAt: string | null;
  createdAt: string;
  departures: ApiAdminDeparture[];
};

export type ApiDestination = {
  id: string;
  slug: string;
  name: string;
  region: string;
  blurb: string;
  description: string;
  imageUrl: string;
  map: { x: number; y: number } | null;
  sortOrder?: number;
  isPublished?: boolean;
};

export type ApiTestimonial = {
  id: string;
  authorName: string;
  authorLocation: string;
  tripTitle: string;
  quote: string;
};

export type ApiUser = {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  role: "CUSTOMER" | "STAFF" | "ADMIN";
};

export type ApiTokenPair = {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
};

export type BookingStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "EXPIRED" | "COMPLETED";
export type PaymentStatus = "UNPAID" | "PARTIALLY_PAID" | "PAID" | "REFUNDED";

export type ApiBooking = {
  reference: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  travellersCount: number;
  unitPricePaise: number;
  totalAmountPaise: number;
  amountPaidPaise: number;
  balancePaise: number;
  contactName: string;
  contactPhone: string;
  contactEmail: string | null;
  customerNotes: string | null;
  holdExpiresAt: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  trip: { slug: string; title: string; image: { url: string; alt: string } | null };
  departure: { id: string; startDate: string; endDate: string };
  travellers: { fullName: string; age: number | null; gender: string | null }[];
};

export type ApiAdminBooking = ApiBooking & {
  id: string;
  source: "WEBSITE" | "WHATSAPP" | "ADMIN";
  internalNotes: string | null;
  cancellationReason: string | null;
  utm: { source: string | null; medium: string | null; campaign: string | null };
  user: { id: string; phone: string; name: string | null; email: string | null };
  payments: {
    id: string;
    provider: string;
    method: string | null;
    amountPaise: number;
    status: string;
    reference: string | null;
    notes: string | null;
    paidAt: string | null;
    createdAt: string;
  }[];
};

export type ApiDashboardSummary = {
  publishedTrips: number;
  pendingBookings: number;
  confirmedThisMonth: number;
  newEnquiries: number;
  revenueThisMonthPaise: number;
  customers: number;
  subscribers: number;
  upcomingDepartures: {
    id: string;
    trip: { title: string; slug: string };
    startDate: string;
    seatsTotal: number;
    seatsBooked: number;
  }[];
};

export type ApiPage<T> = { data: T[]; meta: { total: number; page: number; limit: number; totalPages: number } };

export type UserRole = "CUSTOMER" | "STAFF" | "ADMIN";

export type ApiAdminUser = {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  role: UserRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  bookingsCount: number;
};

export type ApiSubscriber = {
  id: string;
  phone: string;
  name: string | null;
  source: string;
  consentAt: string;
  unsubscribedAt: string | null;
  createdAt: string;
};

export type EnquiryStatus = "NEW" | "CONTACTED" | "CLOSED";

export type ApiEnquiry = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  trip: { slug: string; title: string } | null;
};
