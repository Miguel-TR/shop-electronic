import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import './base.css';
import { Catalogo } from './componentes/Catalogo';
import { Encabezado } from './componentes/Encabezado';
import { Pie } from './componentes/Pie';
import { crearTienda } from './estado';

createRoot(document.getElementById('raiz')!).render(
    <StrictMode>
        <Provider store={crearTienda()}>
            <Encabezado />
            <Catalogo />
            <Pie />
        </Provider>
    </StrictMode>
);
