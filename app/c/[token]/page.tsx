import { MieMapApp } from "@/src/components/MieMapApp";

type CheckpointPageProps = {
  params: Promise<{
    token: string;
  }>;
};

export default async function CheckpointPage({
  params,
}: CheckpointPageProps) {
  const { token } = await params;

  return <MieMapApp checkpointToken={token} />;
}
