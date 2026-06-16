import { useEffect, useState } from 'react';
import axios from 'axios';
import { MetricCard } from '../components/MetricCard';

export default function Dashboard() {
  const [overview, setOverview] =
    useState<any>();

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const res =
      await axios.get(
        'http://localhost:3000/metrics',
      );

    setOverview(res.data);
  }

  if (!overview) {
    return <div>Loading...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">
        ThrottleX Dashboard
      </h1>

      <div className="grid grid-cols-2 gap-4">
        <MetricCard
          title="Allowed"
          value={overview.allowed}
        />

        <MetricCard
          title="Blocked"
          value={overview.blocked}
        />
      </div>
    </div>
  );
}