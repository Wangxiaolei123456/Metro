import {BrowserRouter, Route, Routes} from 'react-router-dom';
import {Sidebar} from '@/components/ui';
import {Dashboard} from '@/pages/Dashboard';
import {MetroData} from '@/pages/MetroData';
import {Activities} from '@/pages/Activities';
import {Airdrops} from '@/pages/Airdrops';
import {Users} from '@/pages/Users';
import {Push} from '@/pages/Push';
import {Products} from '@/pages/Products';

export default function App() {
  return (
    <BrowserRouter>
      <div className="layout">
        <Sidebar />
        <main className="content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/metro" element={<MetroData />} />
            <Route path="/activities" element={<Activities />} />
            <Route path="/airdrops" element={<Airdrops />} />
            <Route path="/users" element={<Users />} />
            <Route path="/push" element={<Push />} />
            <Route path="/products" element={<Products />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
