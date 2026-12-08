// Single API router: route modules register themselves on import (one Vercel function serves /api/*).
import './routes/auth.js';
import './routes/health.js';
import './routes/geo.js';
import './routes/pricing.js';
import './routes/scan.js';
import './routes/partners.js';
import './routes/v1.js';
import './routes/search.js';
import './routes/audit.js';
import './routes/notifications.js';
import './notify.js';
import './partners.js';
import './routes/accounts.js';
import './routes/orders.js';
import './routes/manifests.js';
import './routes/stock.js';
import './routes/ops.js';
import './routes/parcels.js';
import './routes/fleet.js';
import './routes/finance.js';
import './routes/claims.js';
import './routes/stats.js';
import './routes/insights.js';
import './routes/driver.js';
import './routes/shop.js';
import './routes/track.js';

export { handle } from './http.js';
