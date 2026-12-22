import FirstLoad from '@/components/ui/FirstLoad';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <FirstLoad>{children}</FirstLoad>;
}
