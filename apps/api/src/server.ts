import 'dotenv/config';
import { createApiApp } from './app.ts';

const port = Number(process.env.API_PORT || 4000);
const app = createApiApp();

app.listen(port, '0.0.0.0', () => {
  console.log(`[Bashabari API] listening on http://0.0.0.0:${port}/api/v1`);
});
