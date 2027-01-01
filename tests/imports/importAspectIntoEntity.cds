// Extend an imported entity with an imported aspect, including its annotations.
using { Named } from '../annotations/annotation-propagation-aspect';
using { SalesOrders } from '../associations/managedAssociation';

extend SalesOrders with Named;
