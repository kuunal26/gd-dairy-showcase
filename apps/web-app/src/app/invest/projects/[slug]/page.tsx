import { PROJECTS_DATA } from '@/components/invest/projectsData';
import ProjectDetailView from '@/components/invest/ProjectDetailView';
import { notFound } from 'next/navigation';

export function generateStaticParams() {
  return PROJECTS_DATA.map((p) => ({
    slug: p.slug,
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = PROJECTS_DATA.find((p) => p.slug === slug);
  if (!project) return { title: 'Project Not Found' };
  return {
    title: `${project.title.mr} — जीडी डेअरी व जीडी ग्रामशक्ती`,
    description: project.summary.mr,
  };
}

export default async function InvestProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = PROJECTS_DATA.find((p) => p.slug === slug);
  if (!project) notFound();
  return <ProjectDetailView project={project} />;
}
