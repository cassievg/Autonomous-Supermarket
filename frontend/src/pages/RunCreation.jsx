import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { getCategories } from '../services/api/products';
import { createBrainRule, getBrainRuleById } from '../services/api/brainRules';
import { getDefaultInventoryComplete } from '../services/api/dailies';
import { runSim } from '../services/api/runs';

import { DataGrid } from '@mui/x-data-grid';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    MenuItem,
    FormControl,
    InputLabel,
    Select,
    Checkbox,
    FormControlLabel,
    Button
} from '@mui/material';

import './RunCreation.css';

const RunCreation = () => {
    const navigate = useNavigate();

    const [categories, setCategories] = useState([]);
    const [brainRule, setBrainRule] = useState(null);
    const [stockRows, setStockRows] = useState([]);
    const [defaultStockRows, setDefaultStockRows] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [tableVisible, setTableVisible] = useState(false);
    const [createModalVisible, setCreateModalVisible] = useState(false);

    const OPENING_INVENTORY_BUDGET = 40000;
    const OPENING_OPERATING_CASH = 15000;

    const [newProduct, setNewProduct] = useState({
        name: '',
        category_id: '',
        unit_price: '',
        unit_cost: '',
        perishable: false,
        shelf_life: '',
        quantity: ''
    });

    const [selectedProductIds, setSelectedProductIds] = useState({
        type: 'include',
        ids: new Set()
    });

    const [brainRuleForm, setBrainRuleForm] = useState({
        min_stock: '',
        target_stock: '',
        close_to_expiry: ''
    });

    const [appliedBrainRuleId, setAppliedBrainRuleId] = useState(null);

    const [submitError, setSubmitError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [search, setSearch] = useState('');

    const columns = [
        {
            field: 'name',
            headerName: 'Name',
            flex: 1.5,
            minWidth: 180
        },
        {
            field: 'category',
            headerName: 'Category',
            flex: 1.3,
            minWidth: 180
        },
        {
            field: 'unit_price',
            headerName: 'Unit Price',
            type: 'number',
            width: 110,
            valueFormatter: (value) => `$${Number(value).toFixed(2)}`
        },
        {
            field: 'unit_cost',
            headerName: 'Unit Cost',
            type: 'number',
            width: 110,
            valueFormatter: (value) => `$${Number(value).toFixed(2)}`
        },
        {
            field: 'perishable',
            headerName: 'Perishable',
            width: 110
        },
        {
            field: 'shelf_life',
            headerName: 'Shelf Life',
            width: 110,
            valueFormatter: (value) =>
                value === 'N/A' ? value : `${value} days`
        },
        {
            field: 'quantity',
            headerName: 'Quantity',
            type: 'number',
            width: 150,
            editable: true
        }
    ];

    const hasUnsavedRuleChanges =
        Number(brainRuleForm.min_stock) !== brainRule?.min_stock ||
        Number(brainRuleForm.target_stock) !== brainRule?.target_stock ||
        Number(brainRuleForm.close_to_expiry) !== brainRule?.close_to_expiry;

    const toggleTable = () => {
        setTableVisible(prev => !prev);
    };

    const toggleCreateModal = () => {
        setCreateModalVisible(prev => !prev);
    };

    const handleSelectionChange = (newSelection) => {
        setSelectedProductIds(newSelection);
    };

    const handleSearch = (event) => {
        setSearch(event.target.value);
    };

    const handleApplyDefault = () => {
        setStockRows(defaultStockRows);

        setSelectedProductIds({
            type: 'include',
            ids: new Set(
                defaultStockRows
                    .filter(product => product.quantity > 0)
                    .map(product => product.product_id)
            )
        });
    };

    const handleProcessRowUpdate = (updatedRow) => {
        setStockRows(prevRows =>
            prevRows.map(row =>
                row.product_id === updatedRow.product_id
                    ? updatedRow
                    : row
            )
        );

        return updatedRow;
    };

    const handleNewProductChange = (event) => {
        const { name, value } = event.target;

        setNewProduct(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handlePerishableChange = (event) => {
        setNewProduct(prev => ({
            ...prev,
            perishable: event.target.checked,
            shelf_life: event.target.checked ? prev.shelf_life : ''
        }));
    };

    const handleCreateProduct = () => {
        const category = categories.find(
            item => item.id === Number(newProduct.category_id)
        );

        if (!newProduct.name.trim()) {
            alert('Please enter a product name.');
            return;
        }

        if (!category) {
            alert('Please select a category.');
            return;
        }

        const unitPrice = Number(newProduct.unit_price);
        const unitCost = Number(newProduct.unit_cost);
        const quantity = Number(newProduct.quantity);
        const shelfLife = Number(newProduct.shelf_life);

        if (
            newProduct.unit_price === '' ||
            !Number.isFinite(unitPrice) ||
            unitPrice < 0
        ) {
            alert('Please enter a valid unit price.');
            return;
        }

        if (
            newProduct.unit_cost === '' ||
            !Number.isFinite(unitCost) ||
            unitCost < 0
        ) {
            alert('Please enter a valid unit cost.');
            return;
        }

        if (
            newProduct.quantity === '' ||
            !Number.isSafeInteger(quantity) ||
            quantity < Number(brainRule?.min_stock)
        ) {
            alert(`Opening quantity must be at least ${brainRule?.min_stock}.`);
            return;
        }

        if (
            newProduct.perishable &&
            (!Number.isSafeInteger(shelfLife) || shelfLife <= 0)
        ) {
            alert('Please enter a valid shelf life.');
            return;
        }

        const createdProduct = {
            id: `new-${Date.now()}`,
            product_id: `new-${Date.now()}`,
            name: newProduct.name.trim(),
            category: category.name,
            category_ref_id: category.id,
            unit_price: unitPrice,
            unit_cost: unitCost,
            perishable: newProduct.perishable ? 'Yes' : 'No',
            shelf_life: newProduct.perishable ? shelfLife : 'N/A',
            quantity,
            isNew: true
        };

        setStockRows(prev => [...prev, createdProduct]);

        setSelectedProductIds(prev => ({
            ...prev,
            ids: new Set([...prev.ids, createdProduct.product_id])
        }));

        setNewProduct({
            name: '',
            category_id: '',
            unit_price: '',
            unit_cost: '',
            perishable: false,
            shelf_life: '',
            quantity: ''
        });

        setCreateModalVisible(false);
    };

    const handleBrainRuleChange = (event) => {
        const { name, value } = event.target;

        setBrainRuleForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const getAppliedBrainRule = () => {
        if (hasUnsavedRuleChanges) {
            throw new Error('Please save your Brain Rule changes first.');
        }

        return {
            ...brainRule,
            id: appliedBrainRuleId
        };
    };

    const handleSaveBrainRule = async () => {
        try {
            const minStock = Number(brainRuleForm.min_stock);
            const targetStock = Number(brainRuleForm.target_stock);
            const closeToExpiry = Number(brainRuleForm.close_to_expiry);

            if (
                brainRuleForm.min_stock === '' ||
                !Number.isSafeInteger(minStock) ||
                minStock <= 0
            ) {
                throw new Error('Minimum stock must be a positive integer.');
            }

            if (
                brainRuleForm.target_stock === '' ||
                !Number.isSafeInteger(targetStock) ||
                targetStock <= minStock
            ) {
                throw new Error('Target stock must be greater than minimum stock.');
            }

            if (
                brainRuleForm.close_to_expiry === '' ||
                !Number.isSafeInteger(closeToExpiry) ||
                closeToExpiry <= 0
            ) {
                throw new Error('Expiry threshold must be a positive integer.');
            }

            const result = await createBrainRule({
                min_stock: minStock,
                target_stock: targetStock,
                close_to_expiry: closeToExpiry
            });

            setBrainRule({
                id: result.id,
                min_stock: minStock,
                target_stock: targetStock,
                close_to_expiry: closeToExpiry
            });

            setAppliedBrainRuleId(result.id);

            alert('Brain Rule saved successfully.');
        } catch (err) {
            alert(
                err.response?.data?.error ||
                err.message ||
                'Failed to save Brain Rule.'
            );
        }
    };

    const submitRun = async () => {
        setSubmitError('');

        try {
            setSubmitting(true);

            const selectedInventory = stockRows.filter(product =>
                selectedProductIds.ids.has(product.product_id)
            );

            if (selectedInventory.length === 0) {
                throw new Error('Please select at least one product.');
            }

            const rule = getAppliedBrainRule();

            for (const product of selectedInventory) {
                const quantity = Number(product.quantity);

                if (
                    !Number.isSafeInteger(quantity) ||
                    quantity < rule.min_stock
                ) {
                    throw new Error(
                        `${product.name} must have an opening quantity of at least ${rule.min_stock}.`
                    );
                }
            }

            const result = await runSim(selectedInventory, rule);

            navigate(`/runs/${result.run_id}`);
        } catch (err) {
            setSubmitError(
                err.response?.data?.error ||
                err.message ||
                'Failed to initialize the run.'
            );
        } finally {
            setSubmitting(false);
        }
    };

    useEffect(() => {
        const loadSetupData = async () => {
            try {
                const [
                    categoryData,
                    brainRuleData,
                    stockRowsData
                ] = await Promise.all([
                    getCategories(),
                    getBrainRuleById(1),
                    getDefaultInventoryComplete()
                ]);

                setCategories(categoryData);
                setBrainRule(brainRuleData);

                setBrainRuleForm({
                    min_stock: brainRuleData.min_stock,
                    target_stock: brainRuleData.target_stock,
                    close_to_expiry: brainRuleData.close_to_expiry
                });

                setAppliedBrainRuleId(brainRuleData.id);

                setStockRows(stockRowsData);
                setDefaultStockRows(stockRowsData);

                setSelectedProductIds({
                    type: 'include',
                    ids: new Set(
                        stockRowsData
                            .filter(product => product.quantity > 0)
                            .map(product => product.product_id)
                    )
                });
            } catch (err) {
                setError(err.message || 'Failed to load run setup data.');
            } finally {
                setLoading(false);
            }
        };

        loadSetupData();
    }, []);

    return (
        <div className="run-creation">
            <button
                className="run-back-button"
                onClick={() => navigate('/dashboard')}
            >
                Back to Dashboard
            </button>

            <div className="run-page-header">
                <h1>Create New Run</h1>
                <p>
                    Configure your supermarket before starting the 60-day simulation.
                </p>
            </div>

            {loading && <p>Loading setup data...</p>}

            {!loading && error && <p>{error}</p>}

            {!loading && !error && (
                <>
                    <div className="run-setup-section">
                        <div className="run-section-heading">
                            <div>
                                <h2>Opening Financial Position</h2>
                                <p>
                                    Fixed starting budgets for each simulation run.
                                </p>
                            </div>
                        </div>

                        <div className="run-budget-cards">
                            <div className="run-budget-card">
                                <span>Opening Inventory Budget</span>
                                <h3>
                                    A${OPENING_INVENTORY_BUDGET.toLocaleString('en-AU', {
                                        minimumFractionDigits: 2
                                    })}
                                </h3>
                                <p>Maximum budget allocated for opening inventory.</p>
                            </div>

                            <div className="run-budget-card">
                                <span>Opening Operating Cash</span>
                                <h3>
                                    A${OPENING_OPERATING_CASH.toLocaleString('en-AU', {
                                        minimumFractionDigits: 2
                                    })}
                                </h3>
                                <p>Starting cash available for supermarket operations.</p>
                            </div>
                        </div>
                    </div>

                    <div className="run-setup-section">
                        <div className="run-section-heading">
                            <div>
                                <h2>Products List</h2>
                                <p>
                                    Select products and configure their opening stock quantities.
                                </p>
                            </div>

                            <div className="run-action-buttons">
                                <button onClick={handleApplyDefault}>
                                    Apply Default
                                </button>

                                <button onClick={toggleTable}>
                                    {tableVisible ? 'Hide Table' : 'Show Table'}
                                </button>

                                <button onClick={toggleCreateModal}>
                                    Create Product
                                </button>
                            </div>
                        </div>

                        {tableVisible && (
                            <>
                                <TextField
                                    label="Search products"
                                    variant="outlined"
                                    size="small"
                                    value={search}
                                    onChange={handleSearch}
                                    placeholder="Search by name or category..."
                                    sx={{ mb: 2, width: 300 }}
                                />

                                <Paper
                                    className="run-table-paper"
                                    sx={{ height: 550, width: '100%' }}
                                >
                                    <DataGrid
                                        rows={stockRows.filter(product =>
                                            product.name.toLowerCase().includes(search.toLowerCase()) ||
                                            product.category.toLowerCase().includes(search.toLowerCase())
                                        )}
                                        columns={columns}
                                        getRowId={row => row.product_id}
                                        checkboxSelection
                                        disableRowSelectionOnClick
                                        disableRowSelectionExcludeModel
                                        rowSelectionModel={selectedProductIds}
                                        onRowSelectionModelChange={handleSelectionChange}
                                        processRowUpdate={handleProcessRowUpdate}
                                        onProcessRowUpdateError={err => console.error(err)}
                                        initialState={{
                                            sorting: {
                                                sortModel: [
                                                    { field: 'name', sort: 'asc' }
                                                ]
                                            },
                                            pagination: {
                                                paginationModel: {
                                                    pageSize: 10,
                                                    page: 0
                                                }
                                            }
                                        }}
                                        pageSizeOptions={[5, 10, 25, 50]}
                                        sx={{ border: 0 }}
                                    />
                                </Paper>
                            </>
                        )}
                    </div>

                    <div className="run-setup-section">
                        <div className="run-section-heading">
                            <div>
                                <h2>Store Brain Rules</h2>
                                <p>
                                    Configure the inventory monitoring and replenishment thresholds.
                                </p>
                            </div>
                        </div>

                        <div className="brain-rule-fields">
                            <TextField
                                label="Minimum Stock"
                                name="min_stock"
                                type="number"
                                size="small"
                                value={brainRuleForm.min_stock}
                                onChange={handleBrainRuleChange}
                                inputProps={{ min: 1, step: 1 }}
                                helperText="Minimum quantity to maintain."
                            />

                            <TextField
                                label="Target Stock"
                                name="target_stock"
                                type="number"
                                size="small"
                                value={brainRuleForm.target_stock}
                                onChange={handleBrainRuleChange}
                                inputProps={{ min: 1, step: 1 }}
                                helperText="Desired stock after replenishment."
                            />

                            <TextField
                                label="Expiry Threshold (Days)"
                                name="close_to_expiry"
                                type="number"
                                size="small"
                                value={brainRuleForm.close_to_expiry}
                                onChange={handleBrainRuleChange}
                                inputProps={{ min: 1, step: 1 }}
                                helperText="Days remaining before stock is considered close to expiry."
                            />
                        </div>

                        {hasUnsavedRuleChanges && (
                            <button
                                className="run-save-button"
                                onClick={handleSaveBrainRule}
                            >
                                Save Brain Rules
                            </button>
                        )}
                    </div>
                </>
            )}

            <Dialog
                className="run-product-dialog"
                open={createModalVisible}
                onClose={() => setCreateModalVisible(false)}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>Create Product</DialogTitle>

                <DialogContent>
                    <TextField
                        fullWidth
                        margin="normal"
                        label="Product Name"
                        name="name"
                        value={newProduct.name}
                        onChange={handleNewProductChange}
                    />

                    <FormControl fullWidth margin="normal">
                        <InputLabel>Category</InputLabel>
                        <Select
                            name="category_id"
                            value={newProduct.category_id}
                            label="Category"
                            onChange={handleNewProductChange}
                        >
                            {categories.map(category => (
                                <MenuItem key={category.id} value={category.id}>
                                    {category.name}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    <TextField
                        fullWidth
                        margin="normal"
                        label="Unit Price ($)"
                        name="unit_price"
                        type="number"
                        value={newProduct.unit_price}
                        onChange={handleNewProductChange}
                        inputProps={{ min: 0, step: 0.01 }}
                    />

                    <TextField
                        fullWidth
                        margin="normal"
                        label="Unit Cost ($)"
                        name="unit_cost"
                        type="number"
                        value={newProduct.unit_cost}
                        onChange={handleNewProductChange}
                        inputProps={{ min: 0, step: 0.01 }}
                    />

                    <FormControlLabel
                        control={
                            <Checkbox
                                checked={newProduct.perishable}
                                onChange={handlePerishableChange}
                            />
                        }
                        label="Perishable"
                    />

                    {newProduct.perishable && (
                        <TextField
                            fullWidth
                            margin="normal"
                            label="Shelf Life (days)"
                            name="shelf_life"
                            type="number"
                            value={newProduct.shelf_life}
                            onChange={handleNewProductChange}
                            inputProps={{ min: 1, step: 1 }}
                        />
                    )}

                    <TextField
                        fullWidth
                        margin="normal"
                        label="Opening Stock Quantity"
                        name="quantity"
                        type="number"
                        value={newProduct.quantity}
                        onChange={handleNewProductChange}
                        inputProps={{
                            min: brainRule?.min_stock,
                            step: 1
                        }}
                        helperText={`Minimum quantity: ${brainRule?.min_stock}`}
                    />
                </DialogContent>

                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button
                        onClick={() => setCreateModalVisible(false)}
                        color="inherit"
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="contained"
                        onClick={handleCreateProduct}
                    >
                        Create Product
                    </Button>
                </DialogActions>

                <TextField
                    className="run-product-note"
                    disabled
                    variant="standard"
                    value="This product will be added to your master product catalogue and included in this run."
                    multiline
                    sx={{
                        mx: 3,
                        mb: 2,
                        '& .MuiInputBase-input.Mui-disabled': {
                            WebkitTextFillColor: 'gray',
                            fontSize: '0.8rem'
                        }
                    }}
                />
            </Dialog>

            {submitError && (
                <p className="run-submit-error">{submitError}</p>
            )}

            <button
                className="run-submit-button"
                onClick={submitRun}
                disabled={submitting}
            >
                {submitting ? 'Initializing Run...' : 'Complete Initialization'}
            </button>
        </div>
    );
};

export default RunCreation;
