import { Routes, Route, Navigate } from 'react-router-dom';

import Dashboard from './pages/Dashboard';
import RunDetails from './pages/RunDetails';
import RunCreation from './pages/RunCreation';

function App() {
    const runs = [
        { id: 1 },
        { id: 2 },
        { id: 3 }
    ];

    return (
        <Routes>
            <Route path='/' element={<Navigate to='/dashboard' />} />
            <Route path='/dashboard' element={<Dashboard runs={runs} />} />
            <Route path='/runs/create' element={<RunCreation />} />
            <Route path='/runs/:id' element={<RunDetails />} />
        </Routes>
    );
}

export default App;