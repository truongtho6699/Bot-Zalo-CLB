import React from 'react';
import { createRoot } from 'react-dom/client';
import 'zmp-ui/zaui.css';
import './styles.css';
import { CrashBoundary, installCrashHandlers, showCrash } from './lib/crash';
import AppRoot from './app';

installCrashHandlers();
try {
  createRoot(document.getElementById('app')!).render(<CrashBoundary><AppRoot /></CrashBoundary>);
} catch (e) { showCrash(e); }
