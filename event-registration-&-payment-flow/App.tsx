
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import RegistrationFlow from './views/RegistrationFlow';
import AdminDashboard from './views/AdminDashboard';
import AdminReview from './views/AdminReview';

const App: React.FC = () => {
  return (
    <div className="min-h-screen">
      <Routes>
        <Route path="/register" element={<RegistrationFlow />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/review/:id" element={<AdminReview />} />
        <Route path="*" element={<Navigate to="/register" replace />} />
      </Routes>
    </div>
  );
};

export default App;
