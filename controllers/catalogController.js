const express = require('express');
const catalogService = require('../services/catalogService');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const products = await catalogService.getAllCatalogProducts();
    
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
    console.error(error);
  }
});

router.post('/create-product', async (req, res, next) => {
  try {
    const product = req.body;
    const newProduct = await catalogService.createCatalogProduct(product);
    res.status(201).json(newProduct);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
    console.error(error);
  }
});

router.post('/create-product-from-salesforce', async (req, res, next) => {
    try {
      const product = req.body;
      const newProduct = await catalogService.createCatalogProductFromSalesforce(product);
      res.status(201).json(newProduct);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
      console.error(error);
    }
  });

router.put('/update-product/:barcode', async (req, res, next) => {
  try {
    const { barcode } = req.params;
    const updateData = req.body;
    const updatedProduct = await catalogService.updateCatalogProduct(barcode, updateData);

    res.status(200).json(updatedProduct);
  } catch (error) {
    if (error.message === 'Product not found') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
    console.error(error);
  }
});

router.put('/bulk-update-products', async (req, res) => {
  try {
    const data = req.body;
    const result = await catalogService.bulkUpdateCatalogProducts(data);
    res.status(200).json(result);
  } catch (error) {
    if (error.message === 'No products found to update') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
    console.error(error);
  }
});

router.delete('/delete-product/:barcode', async (req, res) => {
  try {
    const { barcode } = req.params;
    const deletedProduct = await catalogService.deleteCatalogProduct(barcode);
    res.status(200).json(deletedProduct);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
    console.error(error);
  }
});

module.exports = router;