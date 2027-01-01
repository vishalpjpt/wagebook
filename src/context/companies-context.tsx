import {
  createContext,
  use,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import {
  SAMPLE_ATTENDANCE_COMPANIES,
  type AttendanceCompany,
} from '../utils/attendance';

interface CompaniesContextValue {
  activeCompanyId: string;
  companies: AttendanceCompany[];
  setActiveCompanyId: Dispatch<SetStateAction<string>>;
  setCompanies: Dispatch<SetStateAction<AttendanceCompany[]>>;
}

const CompaniesContext = createContext<CompaniesContextValue | null>(null);

export function CompaniesProvider({ children }: { children: ReactNode }) {
  const [companies, setCompanies] = useState<AttendanceCompany[]>(() =>
    SAMPLE_ATTENDANCE_COMPANIES.map((company) => ({ ...company }))
  );
  const [activeCompanyId, setActiveCompanyId] = useState(SAMPLE_ATTENDANCE_COMPANIES[0].id);
  const value = useMemo(
    () => ({ companies, setCompanies, activeCompanyId, setActiveCompanyId }),
    [companies, activeCompanyId]
  );

  return <CompaniesContext.Provider value={value}>{children}</CompaniesContext.Provider>;
}

export function useCompanies() {
  const context = use(CompaniesContext);
  if (!context) {
    throw new Error('useCompanies must be used within CompaniesProvider.');
  }
  return context;
}
