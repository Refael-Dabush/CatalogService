const jf = require('jsonfile');

const FILE = 'data/catalogProducts.json';

const getCatalogProducts = async () => {
  try {
    const catalogProducts = await jf.readFile(FILE);
    return catalogProducts;
  } catch (error) {
    throw new Error('Failed to get catalog products');
  }
};

const setCatalogProduct = async (products) => {
  try {
    await jf.writeFile(FILE, { products });
    return products;
  } catch (error) {
    throw new Error(error.message);
  }
};


module.exports = {
  getCatalogProducts,
  setCatalogProduct
};