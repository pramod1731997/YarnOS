// Identifiers come exclusively from this static schema. Request data only enters bound values.
export const relations = {
 units: 'code name',
 companies: 'name',
 machines: 'unit number spindles created',
 motors: 'machine side state quality tpm direction',
 workers: 'id name role unit colour status pay link joined amountPaise',
 worker_history: 'worker date at actor unit pay status amountPaise',
 assignments: 'motor base cover date at actor mode',
 accounts: 'login role unit language salt proof',
 devices: 'id login label state client lastSeen',
 activity_log: 'at actor action target device deviceId reason ref replacement'
};
export const events = {
 qualities: ['grade','q name tube low'],
 rates: ['rate','q spec rate'],
 purchases: ['buy opening','unit q company vendor bill g value due ref'],
 wip_ledger: ['issue adjust move receive heatMove steamLoss','unit q g value ref bucket'],
 cartons: ['pack','serial unit q mid side worker spec gross tare cones tube g value payG rate wage batch covered series heat'],
 allocations: ['allocate','serial unit q company previous'],
 warping_dispatches: ['ship returnKg consume','serial unit q company warp g ref'],
 physical_counts: ['countWarp','warp q month g previous variance'],
 payroll_slips: ['payrun','worker unit start end due earned recovery value replaces adjustment'],
 advances: ['advance','worker unit value'],
 unit_costs: ['electric expense materials','unit month value share kwh due'],
 maintenance_logs: ['repairJob finishJob','unit mid side ref minutes value next'],
 prints: ['labelPrint','serial unit q reprint'],
 slip_voids: ['voidSlip','worker ref replacement note'],
 other_events: ['', 'ref unit worker serial q g value']
};
const integer=new Set('amountPaise machine number spindles tube low rate g value gross tare cones payG wage covered previousWeight variance earned recovery adjustment share kwh minutes reprint'.split(' '));
const constraints={
 units:'UNIQUE(code)', companies:'UNIQUE(name)',
 machines:'UNIQUE(unit,number), FOREIGN KEY(unit) REFERENCES units(code)',
 motors:'UNIQUE(machine,side), FOREIGN KEY(machine) REFERENCES machines(pos)',
 workers:'UNIQUE(id)',worker_history:'FOREIGN KEY(worker) REFERENCES workers(id)',
 accounts:'UNIQUE(login)',devices:'UNIQUE(id), FOREIGN KEY(login) REFERENCES accounts(login)',
 qualities:'UNIQUE(q)',rates:'UNIQUE(spec,date)',cartons:'UNIQUE(serial), FOREIGN KEY(unit) REFERENCES units(code), FOREIGN KEY(q) REFERENCES qualities(q)',
 slip_voids:'UNIQUE(ref)',allocations:'FOREIGN KEY(serial) REFERENCES cartons(serial)'
};
const routes=new Map();
for(const [table,[kinds,fields]] of Object.entries(events)){
 relations[table]='id op kind date at actor '+fields;
 for(const kind of kinds.split(' '))routes.set(kind,table);
}
export const destination=kind=>routes.get(kind)||'other_events';
export const columns=Object.fromEntries(Object.entries(relations).map(([t,s])=>[t,s.split(' ')]));
export function initialize(db){
 db.exec(`CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY,value TEXT NOT NULL) STRICT;
 CREATE TABLE IF NOT EXISTS operations(pos INTEGER PRIMARY KEY,id TEXT UNIQUE NOT NULL,op TEXT UNIQUE NOT NULL,kind TEXT NOT NULL) STRICT;`);
 for(const [table,fields] of Object.entries(columns)){
   const types=fields.map(k=>{
     const numeric=integer.has(k)||(table==='physical_counts'&&k==='previous');
     return '"'+k+'" '+(k==='tpm'?'ANY':numeric?'INTEGER':'TEXT');
   });
   if(constraints[table])types.push(constraints[table]);
   if(events[table])types.push('FOREIGN KEY(pos) REFERENCES operations(pos)');
   db.exec(`CREATE TABLE IF NOT EXISTS ${table}(pos INTEGER PRIMARY KEY, extra TEXT NOT NULL CHECK(json_valid(extra)),${types.join(',')}) STRICT`);
   if(events[table])db.exec(`CREATE INDEX IF NOT EXISTS ${table}_date ON ${table}(date)`);
 }
 db.exec(`CREATE INDEX IF NOT EXISTS by_unit_grade ON cartons(unit,q,date,g,wage);
 CREATE INDEX IF NOT EXISTS by_worker ON cartons(worker,date);
 CREATE INDEX IF NOT EXISTS by_batch ON cartons(batch);
 CREATE INDEX IF NOT EXISTS by_machine ON cartons(mid,q,series);
 CREATE INDEX IF NOT EXISTS stock_history ON wip_ledger(unit,q,date);
 CREATE INDEX IF NOT EXISTS reg ON assignments(motor,date);
 CREATE INDEX IF NOT EXISTS audit ON activity_log(actor,at);
 CREATE INDEX IF NOT EXISTS pay_period ON payroll_slips(worker,end);
 CREATE INDEX IF NOT EXISTS by_warp ON warping_dispatches(warp,q,date);
 CREATE INDEX IF NOT EXISTS access ON devices(login,client);
 CREATE INDEX IF NOT EXISTS label ON prints(serial);
 CREATE INDEX IF NOT EXISTS raw ON purchases(unit,q,date);
 CREATE INDEX IF NOT EXISTS bills ON unit_costs(unit,month);`);
}
