/**
 * Middleware to handle pagination for API responses
 * Extracts pagination parameters from query string and adds pagination info to response
 */
const paginate = (defaultLimit = 10, maxLimit = 100) => {
  return (req, res, next) => {
    // Extract pagination parameters from query string
    const page = parseInt(req.query.page, 10) || 1;
    let limit = parseInt(req.query.limit, 10) || defaultLimit;
    
    // Ensure limit doesn't exceed maximum
    if (limit > maxLimit) limit = maxLimit;
    
    // Calculate skip value for database query
    const skip = (page - 1) * limit;
    
    // Add pagination parameters to request object
    req.pagination = {
      page,
      limit,
      skip
    };
    
    // Add pagination response function to response object
    res.paginate = (data, total) => {
      // Calculate pagination metadata
      const totalPages = Math.ceil(total / limit);
      const hasNextPage = page < totalPages;
      const hasPrevPage = page > 1;
      
      // Return paginated response
      return res.status(200).json({
        status: 'success',
        results: data.length,
        pagination: {
          total,
          totalPages,
          currentPage: page,
          limit,
          hasNextPage,
          hasPrevPage,
          nextPage: hasNextPage ? page + 1 : null,
          prevPage: hasPrevPage ? page - 1 : null
        },
        data
      });
    };
    
    next();
  };
};

/**
 * Helper function to apply pagination to a Mongoose query
 * @param {Object} query - Mongoose query object
 * @param {Object} pagination - Pagination parameters
 * @returns {Object} Modified query with pagination applied
 */
const paginateQuery = (query, pagination) => {
  return query.skip(pagination.skip).limit(pagination.limit);
};

module.exports = {
  paginate,
  paginateQuery
};