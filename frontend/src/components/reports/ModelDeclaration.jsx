
import React from 'react';

import './report.css';
import './ModelDeclaration.css';

const ModelDeclaration = () => {
    return (
        <div className='model-declaration rp'>
            <section className='md-section'>
                <h3>Customer Activity</h3>
                <p>
                    There are 5 customer types in this system. Their visits are calculated using a probability-based generation model.
                    These visits are generated with these probabilities, with inclusion of the effects of their active shopping days.
                    Matching shopping days increases the base probability by a multiplier, increasing the likelihood of the customers' visits when matched.
                    Non-matching shopping days reduce this probability.
                    Customers only visit once a day, with visit probabilities capped at 100%.
                </p>

                <p>
                    Aside from the days of the week, customer active periods can also include the time of the day, though it is not applied to all customers.
                    Those with a time-based active period get arrival times assigned to their active windows during the supermarket's operational time (07:00 - 22:00).
                    Their visits are then sorted chronologically before processing the operational events.
                </p>
            </section>

            <section className='md-section'>
                <h3>Shopping Behaviour and Demand</h3>
                <p>
                    Shopping missions are used to determine the basket contents of customers.
                    There are 5 shopping missions in this system, each determining the basket size, eligible product categories, and the customer's requested product quantity.
                    Each shopping mission has a fixed basket size range, with the final basket content quantities generated within the given range.
                    The customer's preferred categories increase the selection weight 3x, but each product can only be selected once per basket.
                    The available stock can limit fulfilled customer demands to account for customers who came for specific products, which turned out to be unavailable.
                    These occurrences are also documented.
                </p>
            </section>

            <section className='md-section'>
                <h3>Product World and Inventory</h3>
                <p>
                    Products are configured with fixed shelf lives.
                    Their expiry dates, however, are tracked by the inventory lots rather than the product itself.
                    Stock allocation for fulfilling customer demands follows a First Expired, First Out stack, where those closer to expiry are distributed first.
                    Stocks expire at the beginning of the day before customer activity.
                    Expired stock is removed from the inventory at this time, while recording their quantities and values.
                    These expiries also increase write-off and reduces financial performance.
                </p>
            </section>

            <section className='md-section'>
                <h3>Autonomous Store Brain</h3>
                <p>
                    The store brain is given several variables to base its operations from, some of which are editable in the run initialization menu.
                    An ROP (Reorder Point) is used as a minimum threshold for stock quantities. Products whose stock reaches or fall below are considered low in stock.
                    Stockouts are tracked when a product has completely run out. 
                    An observing period is used to track slow-moving products. The brain evaluates product movements over this period. Those whose movements are below its criteria will be considered slow-moving, and they will not be replenished.
                    An expiry threshold is used to check for products reaching their expiry dates. Those whose remaining shelf life fall below this threshold will trigger an expiry warning.
                    When a product does expire, the brain will instead detect its expiry, and remove the lot from stock.
                    All brain activities are stored with the target product and outcomes.
                </p>
            </section>

            <section className='md-section'>
                <h3>Replenishment and Financial Controls</h3>
                <p>
                    Replenishment can be triggered by expiry and low stock.
                    The brain automates replenishment upon detection.
                    There are several statuses for replenishment, namely full order and partial order.
                    A full order happens when there is enough balance to purchase the required quantity, and partial order happens when the balance can only afford some of these quantities.
                    Replenishment deliveries are processed at the beginning of the day, before customer activities.
                    Replenishment activities are also used in budget and cash tracking.
                    Costs are deducted upon stock order placement, with a one-day delivery time.
                    Received deliveries are handled and added to the inventory before customer activities.
                    An opening inventory budget of A$40,000 and an opening operating cash of A$15,000 are used to start the simulation.
                </p>
            </section>

            <section className='md-section'>
                <h3>Model Limitations</h3>
                <p>
                    Customer visits, basket sizes, and their shopping habits are determined using predefined parameters and involve randomization.
                    The simulation always begins on Monday.
                    The supermarket is given an operational time range of 07:00 to 22:00, and only covers 60 days.
                    The store brain uses pre-defined, fixed rules rather than machine learning.
                    Customer demand is generated using the probabilities from predefined shopping missions and category preferences.
                    Customer visits can vary between runs due to randomization.
                    There is no such thing as a 'trend', fluctuating demands and market trends are not simulated.
                </p>
            </section>
        </div>
    );
};

export default ModelDeclaration;
