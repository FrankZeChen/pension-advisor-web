import React from 'react';
import { Layout } from './components/Layout';
import { LifeJourneyPrologue } from './components/LifeJourneyPrologue';
import { PensionProvider, usePension } from './context/PensionContext';
import { InvestPage } from './pages/InvestPage';
import { OverviewPage } from './pages/OverviewPage';
import { PlanPage } from './pages/PlanPage';
import { RetirePage } from './pages/RetirePage';

const AppContent: React.FC = () => {
  const { route, prologueActive } = usePension();

  if (prologueActive) {
    return <LifeJourneyPrologue />;
  }

  let page: React.ReactNode;
  switch (route) {
    case 'plan':
      page = <PlanPage />;
      break;
    case 'invest':
      page = <InvestPage />;
      break;
    case 'retire':
      page = <RetirePage />;
      break;
    case 'overview':
    default:
      page = <OverviewPage />;
      break;
  }

  return <Layout>{page}</Layout>;
};

export const App: React.FC = () => {
  return (
    <PensionProvider>
      <AppContent />
    </PensionProvider>
  );
};

export default App;
