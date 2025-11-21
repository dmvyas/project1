import express from 'express';
import { verifyToken, requireRole } from '../middleware/auth.js';
import Visitor from '../models/Visitor.js';

const router = express.Router();

// GET /api/admin/reports
router.get('/reports', verifyToken, requireRole('admin'), async (req, res) => {
  try {
    const { fromDate, toDate, status } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 200);

    const match = {};
    if (status) match.status = status;

    const pipeline = [
      { $match: match },
      {
        $lookup: {
          from: 'logs',
          let: { vid: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$visitId', '$$vid'] } } },
            { $sort: { createdAt: -1 } },
            { $limit: 1 }
          ],
          as: 'log'
        }
      },
      {
        $addFields: {
          entryTime: { $ifNull: [{ $arrayElemAt: ['$log.entryTime', 0] }, null] },
          exitTime: { $ifNull: [{ $arrayElemAt: ['$log.exitTime', 0] }, null] },
          refTime: { $ifNull: [{ $arrayElemAt: ['$log.entryTime', 0] }, '$createdAt'] }
        }
      }
    ];

    if (fromDate || toDate) {
      const start = fromDate ? new Date(fromDate) : new Date('1970-01-01T00:00:00.000Z');
      start.setHours(0, 0, 0, 0);
      const end = toDate ? new Date(toDate) : new Date('2999-12-31T23:59:59.999Z');
      end.setHours(23, 59, 59, 999);
      pipeline.push({ $match: { refTime: { $gte: start, $lte: end } } });
    }

    pipeline.push({ $sort: { createdAt: -1 } });

    const facetPipeline = [
      ...pipeline,
      {
        $project: {
          name: 1,
          flatNo: 1,
          purpose: 1,
          status: 1,
          entryTime: 1,
          exitTime: 1
        }
      }
    ];

    const [agg] = await Visitor.aggregate([
      {
        $facet: {
          results: [ ...facetPipeline, { $skip: (page - 1) * limit }, { $limit: limit } ],
          total: [ ...pipeline, { $count: 'count' } ]
        }
      }
    ]).exec();

    const results = agg.results || [];
    const count = (agg.total && agg.total[0] && agg.total[0].count) || 0;
    const pages = Math.max(Math.ceil(count / limit), 1);
    return res.json({ results, count, page, pages });
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

export default router;
