import './ui/style.css';
import { App } from './ui/app';

const app = new App(document.getElementById('game') as HTMLCanvasElement, document.getElementById('ui')!);
app.menu();
if (import.meta.env.DEV) (window as unknown as { app: App }).app = app;
