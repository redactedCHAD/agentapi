"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = handler;
function handler(_req, res) {
    res.json({
        status: 'ok',
        service: 'agentapi-cloud-gateway',
        version: '0.1.0',
        endpoints: [
            'GET  /api/v1/customers',
            'POST /api/v1/customers',
            'GET  /api/v1/customers/:id',
            'GET  /api/v1/invoices',
            'POST /api/v1/invoices',
            'GET  /api/v1/vendors',
            'GET  /api/v1/items',
            'GET  /api/v1/reports/{profit-loss,balance-sheet}',
            'GET  /api/v1/health',
        ],
        docs: 'https://docs.agentapi.website',
    });
}
