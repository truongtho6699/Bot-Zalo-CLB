import React from 'react';
import { createRoot } from 'react-dom/client';
import 'zmp-ui/zaui.css';
import './styles.css';
import AppRoot from './app';

createRoot(document.getElementById('app')!).render(<AppRoot />);
