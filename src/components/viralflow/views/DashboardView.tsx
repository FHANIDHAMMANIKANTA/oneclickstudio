import React, { useState, useEffect } from 'react';
import { Settings, CheckCircle2, ArrowRight } from 'lucide-react';
import { ViralFlowTab } from '../Sidebar';
import { SocialAccountAnalyzer, AnalyzerPlatform } from '../SocialAccountAnalyzer';
import { BestTimeToPostWeekly } from '../BestTimeToPostWeekly';
import { ConnectedAccountData } from '../../../utils/apiClient';

interface DashboardViewProps {
  onNavigate: (tab: ViralFlowTab) => void;
  onNewPost: () => void;
  connectedAccounts?: ConnectedAccountData[];
  selectedPlatform?: AnalyzerPlatform;
  onSelectPlatform?: (platform: AnalyzerPlatform) => void;
  onAccountUpdated?: (account: ConnectedAccountData) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onNewPost,
  connectedAccounts = [],
  selectedPlatform,
  onSelectPlatform,
  onAccountUpdated,
}) => {
  const [internalPlatform, setInternalPlatform] = useState<AnalyzerPlatform>(() => {
    if (selectedPlatform) return selectedPlatform;
    if (connectedAccounts.length > 0) return connectedAccounts[0].platform;
    return 'instagram';
  });

  useEffect(() => {
    if (selectedPlatform) {
      setInternalPlatform(selectedPlatform);
    }
  }, [selectedPlatform]);

  const activePlatform = selectedPlatform || internalPlatform;
  const handlePlatformChange = (p: AnalyzerPlatform) => {
    setInternalPlatform(p);
    onSelectPlatform?.(p);
  };

  return (
    <div className="space-y-8 text-left">
      <div className="card-brutal p-3.5 bg-[#FFFDF8] border-2 border-[#0A0A0A] shadow-brutal-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 font-mono font-bold text-[#0A0A0A]">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            {connectedAccounts.length > 0
              ? `${connectedAccounts.length} / 8 Real Social Accounts Synced`
              : 'No social accounts connected yet — connect an account in Settings to view real followers & posts'}
          </span>
        </div>

        <button
          onClick={() => onNavigate('settings')}
          className="px-3 py-1.5 bg-[#0A0A0A] hover:bg-[#FF5B37] text-white font-display font-bold text-[11px] border border-[#0A0A0A] flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>Connect / Manage 8 Accounts</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <SocialAccountAnalyzer
        activePlatform={activePlatform}
        onPlatformChange={handlePlatformChange}
        connectedAccounts={connectedAccounts}
        onConnectPlatform={() => onNavigate('settings')}
        onAccountUpdated={onAccountUpdated}
      />

      <BestTimeToPostWeekly
        selectedPlatform={activePlatform}
        onSelectPlatform={handlePlatformChange}
        onSchedulePost={(_day, _time, _plat) => {
          onNewPost();
        }}
      />
    </div>
  );
};
