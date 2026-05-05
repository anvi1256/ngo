/**
 * Pagination utility for consistent API responses
 */

/**
 * Get pagination params from query
 */
function getPagination(query) {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(parseInt(query.limit) || 10, 100); // max 100 per page
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

/**
 * Build paginated response envelope
 */
function paginatedResponse(data, total, page, limit) {
  const totalPages = Math.ceil(total / limit);
  return {
    success: true,
    data,
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

/**
 * Standard success response
 */
function successResponse(res, data, message = 'Success', statusCode = 200) {
  return res.status(statusCode).json({ success: true, message, data });
}

/**
 * Standard error response
 */
function errorResponse(res, message = 'An error occurred', statusCode = 500) {
  return res.status(statusCode).json({ success: false, message });
}

module.exports = { getPagination, paginatedResponse, successResponse, errorResponse };
