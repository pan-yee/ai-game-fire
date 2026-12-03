import './styles.css';
import { GameApp } from './ui/appController';

const mount = document.getElementById('app');
if (mount) {
  new GameApp(mount);
}
