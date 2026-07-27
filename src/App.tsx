import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { RoomAllocationView } from './components/RoomAllocationView';
import { FeeManagementView } from './components/FeeManagementView';
import { ComplaintTrackingView } from './components/ComplaintTrackingView';
import { AttendanceView } from './components/AttendanceView';
import { VisitorManagementView } from './components/VisitorManagementView';
import { LeaveRequestsView } from './components/LeaveRequestsView';
import { SqlInspectorView } from './components/SqlInspectorView';
import { AiAssistantView } from './components/AiAssistantView';

function MainApp() {
  const { isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-400">Initializing Smart Hostel Engine...</p>
        </div>
      </div>
    );
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView setActiveTab={setActiveTab} />;
      case 'rooms':
        return <RoomAllocationView />;
      case 'fees':
        return <FeeManagementView />;
      case 'complaints':
        return <ComplaintTrackingView />;
      case 'attendance':
        return <AttendanceView />;
      case 'visitors':
        return <VisitorManagementView />;
      case 'leaves':
        return <LeaveRequestsView />;
      case 'sql_inspector':
        return <SqlInspectorView />;
      case 'ai_assistant':
        return <AiAssistantView />;
      default:
        return <DashboardView setActiveTab={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-100/70 font-sans text-slate-800 flex flex-col">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <div className="flex-1 flex flex-col lg:flex-row max-w-7xl w-full mx-auto my-0 lg:my-6 lg:px-6 gap-6">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

        <main className="flex-1 p-4 lg:p-0 overflow-hidden">{renderTabContent()}</main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
