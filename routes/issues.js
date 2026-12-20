const express = require('express');
const router = express.Router();

const {
  createIssue,
  deleteIssue,
  getAllIssues,
  updateIssue,
  getIssue,
} = require('../controllers/issues');

router.route('/').post(createIssue).get(getAllIssues);
router.route('/:id').get(getIssue).patch(updateIssue).delete(deleteIssue);

module.exports = router;
