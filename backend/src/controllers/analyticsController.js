const analyticsService = require('../services/analyticsService');
const { Parser } = require('@json2csv/plainjs');
const PDFDocument = require('pdfkit');

const analyticsController = {
  async getDashboard(req, res, next) {
    try {
      const kpis = await analyticsService.getDashboardKPIs();
      res.json({ success: true, data: kpis });
    } catch (err) {
      next(err);
    }
  },

  async getFuelEfficiency(req, res, next) {
    try {
      const data = await analyticsService.getFuelEfficiency();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getVehicleROI(req, res, next) {
    try {
      const data = await analyticsService.getVehicleROI();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getCostTrends(req, res, next) {
    try {
      const months = parseInt(req.query.months) || 6;
      const data = await analyticsService.getCostTrends(months);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getDriverPerformance(req, res, next) {
    try {
      const data = await analyticsService.getDriverPerformance();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getFleetSummary(req, res, next) {
    try {
      const data = await analyticsService.getFleetSummary();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async exportCSV(req, res, next) {
    try {
      const { type } = req.params;
      const { startDate, endDate } = req.query;
      const data = await analyticsService.getReportData(type, startDate, endDate);

      if (data.length === 0) {
        return res.status(404).json({ success: false, error: 'No data to export' });
      }

      const parser = new Parser();
      const csv = parser.parse(data);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=${type}-report.csv`);
      res.send(csv);
    } catch (err) {
      next(err);
    }
  },

  async exportPDF(req, res, next) {
    try {
      const { type } = req.params;
      const { startDate, endDate } = req.query;
      const data = await analyticsService.getReportData(type, startDate, endDate);

      const doc = new PDFDocument({ margin: 50 });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=${type}-report.pdf`);
      doc.pipe(res);

      // Title
      doc.fontSize(20).text(`Fleet Management - ${type.charAt(0).toUpperCase() + type.slice(1)} Report`, { align: 'center' });
      doc.moveDown();
      doc.fontSize(10).text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
      if (startDate) doc.text(`From: ${startDate}`, { align: 'center' });
      if (endDate) doc.text(`To: ${endDate}`, { align: 'center' });
      doc.moveDown(2);

      // Table data
      if (data.length > 0) {
        const headers = Object.keys(data[0]);
        const colWidth = (doc.page.width - 100) / Math.min(headers.length, 5);

        // Header row
        doc.fontSize(8).font('Helvetica-Bold');
        headers.slice(0, 5).forEach((header, i) => {
          doc.text(header.replace(/_/g, ' ').toUpperCase(), 50 + i * colWidth, doc.y, {
            width: colWidth,
            continued: i < Math.min(headers.length, 5) - 1,
          });
        });
        doc.moveDown();

        // Data rows
        doc.font('Helvetica').fontSize(7);
        data.forEach((row) => {
          if (doc.y > doc.page.height - 100) {
            doc.addPage();
          }
          const y = doc.y;
          headers.slice(0, 5).forEach((header, i) => {
            const val = row[header] != null ? String(row[header]).substring(0, 20) : '-';
            doc.text(val, 50 + i * colWidth, y, { width: colWidth });
          });
          doc.moveDown(0.5);
        });

        doc.moveDown();
        doc.fontSize(10).text(`Total records: ${data.length}`, { align: 'right' });
      } else {
        doc.text('No data available for the selected period.');
      }

      doc.end();
    } catch (err) {
      next(err);
    }
  },
};

module.exports = analyticsController;
