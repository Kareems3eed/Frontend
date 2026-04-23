import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/Button';
import { RoleBadge } from '../components/RoleBadge';

const DashboardPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex-shrink-0 flex items-center">
              <span className="text-xl font-bold text-indigo-600">EgyBell</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex flex-col items-end mr-2">
                <span className="text-sm font-medium text-gray-900">{user.email}</span>
                <RoleBadge role={user.role} />
              </div>
              <Button 
                variant="secondary" 
                onClick={handleLogout}
                className="py-1 px-4 text-sm"
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl shadow-sm p-10 text-center animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight mb-4">
            Successfully Authenticated!
          </h1>
          <p className="text-xl text-gray-500 max-w-2xl mx-auto">
            Welcome back, <span className="font-semibold text-gray-900">{user.email}</span>. 
            You are currently logged in with the <span className="text-indigo-600 font-bold">{user.role}</span> role.
          </p>
          
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
            {[
              { title: 'Secure Session', desc: 'Protected by JWT with silent auto-refresh mechanism.' },
              { title: 'Role Based', desc: 'Permissions and access levels managed by your role.' },
              { title: 'Responsive', desc: 'Optimized for all devices using Tailwind CSS.' }
            ].map((feature, i) => (
              <div key={i} className="p-6 bg-gray-50 rounded-2xl border border-gray-100 hover:border-indigo-200 transition-all cursor-default">
                <h3 className="font-bold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default DashboardPage;
