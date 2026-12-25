// Job Categories with Subcategories
export interface SubCategory {
  id: string;
  name: string;
  count: number;
}

export interface JobCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  count: number;
  subcategories: SubCategory[];
}

export const jobCategories: JobCategory[] = [
  {
    id: "technology",
    name: "Technology",
    icon: "Code",
    color: "from-brand-500 to-brand-500",
    count: 0,
    subcategories: [
      { id: "frontend", name: "Frontend Development", count: 0 },
      { id: "backend", name: "Backend Development", count: 0 },
      { id: "fullstack", name: "Full Stack Development", count: 0 },
      { id: "mobile", name: "Mobile Development", count: 0 },
      { id: "devops", name: "DevOps & Cloud", count: 0 },
      { id: "data-science", name: "Data Science & AI", count: 0 },
      { id: "cybersecurity", name: "Cybersecurity", count: 0 },
      { id: "qa", name: "QA & Testing", count: 0 },
    ],
  },
  {
    id: "design",
    name: "Design",
    icon: "Palette",
    color: "from-brand-500 to-pink-500",
    count: 0,
    subcategories: [
      { id: "ui-ux", name: "UI/UX Design", count: 0 },
      { id: "graphic", name: "Graphic Design", count: 0 },
      { id: "product", name: "Product Design", count: 0 },
      { id: "motion", name: "Motion Design", count: 0 },
      { id: "brand", name: "Brand Design", count: 0 },
    ],
  },
  {
    id: "marketing",
    name: "Marketing",
    icon: "Megaphone",
    color: "from-orange-500 to-amber-500",
    count: 0,
    subcategories: [
      { id: "digital", name: "Digital Marketing", count: 0 },
      { id: "seo", name: "SEO & SEM", count: 0 },
      { id: "content", name: "Content Marketing", count: 0 },
      { id: "social", name: "Social Media", count: 0 },
      { id: "email", name: "Email Marketing", count: 0 },
      { id: "analytics", name: "Marketing Analytics", count: 0 },
    ],
  },
  {
    id: "sales",
    name: "Sales",
    icon: "TrendingUp",
    color: "from-green-500 to-emerald-500",
    count: 0,
    subcategories: [
      { id: "account-exec", name: "Account Executive", count: 0 },
      { id: "sdr", name: "Sales Development", count: 0 },
      { id: "enterprise", name: "Enterprise Sales", count: 0 },
      { id: "sales-ops", name: "Sales Operations", count: 0 },
      { id: "customer-success", name: "Customer Success", count: 0 },
    ],
  },
  {
    id: "finance",
    name: "Finance",
    icon: "DollarSign",
    color: "from-emerald-500 to-brand-500",
    count: 0,
    subcategories: [
      { id: "accounting", name: "Accounting", count: 0 },
      { id: "financial-analyst", name: "Financial Analysis", count: 0 },
      { id: "investment", name: "Investment Banking", count: 0 },
      { id: "tax", name: "Tax & Audit", count: 0 },
      { id: "payroll", name: "Payroll", count: 0 },
    ],
  },
  {
    id: "hr",
    name: "Human Resources",
    icon: "Users",
    color: "from-rose-500 to-red-500",
    count: 0,
    subcategories: [
      { id: "recruiting", name: "Recruiting", count: 0 },
      { id: "hr-manager", name: "HR Management", count: 0 },
      { id: "training", name: "Training & Development", count: 0 },
      { id: "compensation", name: "Compensation & Benefits", count: 0 },
    ],
  },
  {
    id: "operations",
    name: "Operations",
    icon: "Settings",
    color: "from-gray-500 to-gray-600",
    count: 0,
    subcategories: [
      { id: "project-mgmt", name: "Project Management", count: 0 },
      { id: "supply-chain", name: "Supply Chain", count: 0 },
      { id: "logistics", name: "Logistics", count: 0 },
      { id: "facilities", name: "Facilities", count: 0 },
    ],
  },
  {
    id: "healthcare",
    name: "Healthcare",
    icon: "Heart",
    color: "from-red-500 to-rose-500",
    count: 0,
    subcategories: [
      { id: "nursing", name: "Nursing", count: 0 },
      { id: "medical", name: "Medical Practitioners", count: 0 },
      { id: "pharma", name: "Pharmaceutical", count: 0 },
      { id: "health-admin", name: "Healthcare Admin", count: 0 },
    ],
  },
];
