const row = (title: string, detail: string, status: string) => ({ title, detail, status });
const field = (label: string, type = 'text') => ({ label, type });
const form = (label: string, fields: any[]) => ({ label, fields });
const moduleDef = (heading: string, summary: string, rows: any[], entry: any = null) => ({ heading, summary, rows, entry });

export const operations: Record<string, any> = {
  rider: {
    metrics: [['Shift', '06:00 AM'], ['Assigned stops', '0'], ['Completed', '0'], ['Shift Earnings', '₹0']],
    modules: {
      Deliveries: moduleDef('Delivery stops', 'Assigned morning route · Satara', []),
      Route: moduleDef('Morning route', 'Stop sequence', []),
      Earnings: moduleDef('Earnings & payouts', 'Fortnightly statement', [])
    }
  },
  warehouse: {
    metrics: [['Stock on hand', '0 packs'], ['Low stock', '0 items'], ['Cold room', '--'], ['Packing tasks', '0']],
    modules: {
      Inventory: moduleDef(
        'Batch inventory',
        'Review earliest expiry first across live warehouse batches.',
        [],
        form('Record stock batch', [field('Product'), field('Batch number'), field('Units', 'number'), field('Manufacturing date', 'date'), field('Expiry date', 'date')])
      ),
      Packing: moduleDef('Packing & dispatch', 'Manage live dispatch tasks.', []),
      Reports: moduleDef('Warehouse reports', 'Live operational readings and statements', [])
    }
  },
  transport: {
    metrics: [['Collection stops', '0'], ['Milk planned', '0 L'], ['Milk cans', '0'], ['Vehicle temp.', '--']],
    modules: {
      Routes: moduleDef('Pickup routes', 'Assigned collection run', []),
      Collections: moduleDef(
        'Milk collections',
        'Record live quantities and cans.',
        [],
        form('Record pickup', [field('Farmer ID'), field('Collection center'), field('Milk quantity (L)', 'number'), field('Can count', 'number'), field('Pickup time'), field('Temperature (°C)', 'decimal')])
      ),
      Earnings: moduleDef('Transport earnings', 'Monthly payout overview', [])
    }
  },
  production: {
    metrics: [['Milk intake', '0 L'], ['Daily target', '0 L'], ['Produce target', '0 kg'], ['Open batches', '0']],
    modules: {
      Processing: moduleDef(
        'Milk intake & quality',
        'Record live FAT, SNF and acceptance readings.',
        [],
        form('Record milk intake', [field('Intake reference'), field('Accepted milk (L)', 'number'), field('Rejected milk (L)', 'unsigned'), field('FAT (%)', 'percentage'), field('SNF (%)', 'percentage'), field('Quality result')])
      ),
      Production: moduleDef(
        'Manufacturing batches',
        'Track live manufacturing batches.',
        [],
        form('Create production batch', [field('Product'), field('Batch number'), field('Quantity', 'number'), field('Raw material'), field('Manufacturing date', 'date'), field('Expiry date', 'date')])
      ),
      Reports: moduleDef('Production reports', 'Live quality and output summary', [])
    }
  },
  farmer: {
    metrics: [['Today’s milk', '0 L'], ['Month to date', '0 L'], ['FAT / SNF', '--'], ['Rate', '₹0/L']],
    modules: {
      'Milk Records': moduleDef('Milk collection records', 'Your verified collection slips will appear here.', []),
      Earnings: moduleDef('Farmer ledger', 'Verified collections and settlements', []),
      Rewards: moduleDef('Membership & benefits', 'FPC membership status and benefits', [])
    }
  },
  admin: {
    metrics: [['Customers', '0'], ['Subscriptions', '0'], ['Orders today', '0'], ['Milk collected', '0 L'], ['Revenue today', '₹0'], ['Pending payouts', '0']],
    modules: {
      Operations: moduleDef('Operations overview', 'Live activity across the dairy network', []),
      Finance: moduleDef('Finance overview', 'Totals and reconciliation queues', []),
      Users: moduleDef(
        'Users & roles',
        'Staff and customer account management.',
        [],
        form('Record staff request', [field('Staff name'), field('Assigned role'), field('Location')])
      ),
      Settings: moduleDef(
        'Business settings',
        'Production configuration and parameters.',
        [
          row('Wallet warning threshold', 'Default warning below ₹200', '₹200'),
          row('Delivery slots', 'Morning / Evening', '2 slots'),
        ],
        form('Record configuration change', [field('Setting name'), field('New value')])
      )
    }
  }
};

export const statusFlow: Record<string, Record<string, string>> = {
  Packing: { Pending: 'Packed', Packed: 'Ready for dispatch', 'Ready for dispatch': 'Handed over' },
  Production: { 'In progress': 'Quality review', 'Quality review': 'Approved', Recorded: 'In progress' },
  Users: { Active: 'Inactive', Inactive: 'Active' }
};
