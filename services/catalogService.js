const catalogRepoFile = require('../repositories/catalogRepoFile');
const { connectAndPublish } = require('./salesforceService');

const getAllCatalogProducts = async () => {
  try {
    const { products } = await catalogRepoFile.getCatalogProducts();

    return products;
  } catch (error) {
    throw new Error(error.message);
  }
};

const createCatalogProduct = async (product) => {
  try {
    const { products } = await catalogRepoFile.getCatalogProducts();
    const id = products.length + 1;

    let action = 'create';
    let barcode;
    do {
      barcode = Math.floor(1000000000 + Math.random() * 9000000000).toString();
    } while (products.some(p => p.barcode === barcode));
    
    const newProduct = {
      id,
      barcode,
      ...product
    };

    products.push(newProduct);
    await catalogRepoFile.setCatalogProduct(products);

    // if (newProduct.salesforce_id) {
    //     action = 'update';
    // }

    setImmediate(async () => {
      try {
        await connectAndPublish({
          barcode: newProduct.barcode,
          payload: newProduct
        }, action);
      } catch (err) {
        console.error('Background Salesforce sync failed:', err);
      }
    });

    return newProduct;
  } catch (error) {
    throw new Error(error.message);
  }
};

const createCatalogProductFromSalesforce = async (product) => {
    try {
        const { products } = await catalogRepoFile.getCatalogProducts();
        const id = products.length + 1;
        
        let barcode;
        do {
          barcode = Math.floor(1000000000 + Math.random() * 9000000000).toString();
        } while (products.some(p => p.barcode === barcode));
        
        const newProduct = {
          id,
          barcode,
          ...product
        };
    
        products.push(newProduct);
        await catalogRepoFile.setCatalogProduct(products);
    
        return newProduct;
      } catch (error) {
        throw new Error(error.message);
      }
};

const updateCatalogProduct = async (barcode, updateData) => {
  try {
    const { products } = await catalogRepoFile.getCatalogProducts();
    const productIndex = products.findIndex(p => p.barcode === barcode);
    if (productIndex === -1) {
      throw new Error('Product not found');
    }
    const updatedProduct = { ...products[productIndex], ...updateData };
    products[productIndex] = updatedProduct;
    await catalogRepoFile.setCatalogProduct(products);

    // Only if save is successful, send to Salesforce in background
    setImmediate(async () => {
      try {
        await connectAndPublish({
          barcode: updatedProduct.barcode,
          payload: updatedProduct
        }, 'update');
      } catch (err) {
        console.error('Background Salesforce sync failed:', err);
      }
    });

    return updatedProduct;
  } catch (error) {
    throw new Error(error.message);
  }
};

const bulkUpdateCatalogProducts = async (productsToUpdate) => {
  try {
    const { products } = await catalogRepoFile.getCatalogProducts();
    const updatedProducts = [];
    const notFoundBarcodes = [];

    // Update each product in the array
    productsToUpdate.forEach(({ barcode, ...updateData }) => {
      const productIndex = products.findIndex(p => p.barcode === barcode);
      
      if (productIndex === -1) {
        notFoundBarcodes.push(barcode);
      } else {
        // Update the product
        const updatedProduct = { ...products[productIndex], ...updateData };
        products[productIndex] = updatedProduct;
        updatedProducts.push(updatedProduct);
      }
    });

    // If no products were found, throw error
    if (updatedProducts.length === 0) {
      throw new Error('No products found to update');
    }

    // Save all changes at once
    await catalogRepoFile.setCatalogProduct(products);

    // Send Salesforce events for each updated product in background
      setImmediate(async () => {
        try {
          await connectAndPublish({
            barcode: 'bulk',
            payload: updatedProducts
          }, 'update');
        } catch (err) {
          console.error('Background Salesforce sync failed for bulk update:', err);
        }
      });


    return {
      updated: updatedProducts.length,
      updatedProducts,
      notFound: notFoundBarcodes.length > 0 ? notFoundBarcodes : undefined
    };
  } catch (error) {
    throw new Error(error.message);
  }
};

const deleteCatalogProduct = async (barcode) => {
  try {
    const { products } = await catalogRepoFile.getCatalogProducts();
    const productIndex = products.findIndex(p => p.barcode === barcode);
    if (productIndex === -1) {
      throw new Error('Product not found');
    }

    const deletedProduct = products[productIndex];
    
    // Save file FIRST (remove product from array)
    products.splice(productIndex, 1);
    await catalogRepoFile.setCatalogProduct(products);

    // Only if save is successful, send to Salesforce in background
    setImmediate(async () => {
      try {
        await connectAndPublish({
          barcode: deletedProduct.barcode,
          payload: deletedProduct
        }, 'delete');
      } catch (err) {
        console.error('Background Salesforce sync failed:', err);
      }
    });

    return { message: 'Product deleted successfully' };
  } catch (error) {
    throw new Error(error.message);
  }
};

module.exports = {
  getAllCatalogProducts,
  createCatalogProduct,
  createCatalogProductFromSalesforce,
  updateCatalogProduct,
  bulkUpdateCatalogProducts,
  deleteCatalogProduct
};  