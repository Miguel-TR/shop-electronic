import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import './base.css';
import { Encabezado } from './componentes/Encabezado';
import { Pantalla } from './componentes/Pantalla';
import { Pie } from './componentes/Pie';
import { crearTienda } from './estado';

createRoot(document.getElementById('raiz')!).render(
    <StrictMode>
        <Provider store={crearTienda()}>
            <Encabezado />
            <Pantalla ruta={window.location.pathname} />
            <Pie />
        </Provider>
    </StrictMode>
);
