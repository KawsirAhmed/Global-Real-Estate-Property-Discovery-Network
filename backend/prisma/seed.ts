import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...\n');

  // ── USERS ──────────────────────────────────────────────

  const passwordHash = await bcrypt.hash('password123', 10);

  // Owner
  const owner = await prisma.user.upsert({
    where: { email: 'owner@property.com' },
    update: {},
    create: {
      email: 'owner@property.com',
      password: passwordHash,
      role: 'OWNER',
      name: 'Kawsir Ahmed',
      phone: '01700000001',
      occupation: 'Property Owner',
    },
  });
  console.log('✅ Owner created:', owner.email);

  // Managers
  const manager1 = await prisma.user.upsert({
    where: { email: 'manager1@property.com' },
    update: {},
    create: {
      email: 'manager1@property.com',
      password: passwordHash,
      role: 'MANAGER',
      name: 'Rahim Uddin',
      phone: '01700000002',
      occupation: 'Building Manager',
    },
  });

  const manager2 = await prisma.user.upsert({
    where: { email: 'manager2@property.com' },
    update: {},
    create: {
      email: 'manager2@property.com',
      password: passwordHash,
      role: 'MANAGER',
      name: 'Kamal Hossain',
      phone: '01700000003',
      occupation: 'Building Manager',
    },
  });
  console.log('✅ Managers created');

  // Workers
  const workerData = [
    { email: 'electrician@property.com', name: 'Jalal Miah', position: 'Electrician' },
    { email: 'plumber@property.com', name: 'Babul Khan', position: 'Plumber' },
    { email: 'cleaner@property.com', name: 'Salam Ali', position: 'Cleaner' },
    { email: 'security@property.com', name: 'Rafiq Ahmed', position: 'Security Guard' },
  ];

  const workers = [];
  for (const w of workerData) {
    const user = await prisma.user.upsert({
      where: { email: w.email },
      update: {},
      create: {
        email: w.email,
        password: passwordHash,
        role: 'WORKER',
        name: w.name,
        phone: `0170000${Math.floor(1000 + Math.random() * 9000)}`,
      },
    });
    workers.push(user);
  }
  console.log('✅ Workers created');

  // Tenant users
  const tenantNames = [
    'Aminul Islam', 'Fatema Begum', 'Hassan Ali', 'Nusrat Jahan',
    'Tariq Rahman', 'Sabina Akter', 'Imran Hossain', 'Razia Sultana',
    'Mahbub Alam', 'Nasreen Akhter', 'Shamim Reza', 'Farida Yasmin',
    'Zahid Hasan', 'Taslima Khatun', 'Abul Kashem', 'Monira Begum',
    'Delwar Hossain', 'Salma Akter', 'Rafiqul Islam', 'Anjuman Ara',
  ];

  const tenantUsers = [];
  for (let i = 0; i < tenantNames.length; i++) {
    const user = await prisma.user.upsert({
      where: { email: `tenant${i + 1}@property.com` },
      update: {},
      create: {
        email: `tenant${i + 1}@property.com`,
        password: passwordHash,
        role: 'TENANT',
        name: tenantNames[i],
        phone: `0171${String(i + 1).padStart(7, '0')}`,
        occupation: ['Teacher', 'Engineer', 'Doctor', 'Business', 'Banker', 'Government Officer'][i % 6],
      },
    });
    tenantUsers.push(user);
  }
  console.log(`✅ ${tenantUsers.length} tenant users created`);

  // ── EMPLOYEE PROFILES ──────────────────────────────────

  for (const [i, w] of workers.entries()) {
    await prisma.employee.upsert({
      where: { userId: w.id },
      update: {},
      create: {
        userId: w.id,
        position: workerData[i].position,
        department: 'Maintenance',
        salary: 12000 + Math.floor(Math.random() * 8000),
        eidBonus: 5001,
        joinDate: new Date('2024-01-15'),
      },
    });
  }

  // Manager employees
  await prisma.employee.upsert({
    where: { userId: manager1.id },
    update: {},
    create: {
      userId: manager1.id,
      position: 'Building Manager',
      department: 'Administration',
      salary: 25001,
      eidBonus: 10000,
      joinDate: new Date('2023-06-01'),
    },
  });

  await prisma.employee.upsert({
    where: { userId: manager2.id },
    update: {},
    create: {
      userId: manager2.id,
      position: 'Assistant Manager',
      department: 'Administration',
      salary: 20000,
      eidBonus: 8000,
      joinDate: new Date('2024-03-01'),
    },
  });
  console.log('✅ Employee profiles created');

  // ── BUILDINGS ──────────────────────────────────────────

  const buildingData = [
    { name: 'Al-Amin Tower', address: 'House 12, Road 5, Dhanmondi, Dhaka-1205', totalFlats: 30 },
    { name: 'Green Valley', address: 'House 45, Road 8, Mirpur-10, Dhaka-1216', totalFlats: 25 },
    { name: 'Sunrise Residency', address: 'House 78, Road 3, Uttara Sector-7, Dhaka-1230', totalFlats: 25 },
  ];

  const buildings = [];
  for (const b of buildingData) {
    const building: any = await prisma.building.upsert({
      where: { id: buildings.length + 1 },
      update: {},
      create: b,
    });
    buildings.push(building);
  }
  console.log('✅ Buildings created');

  // ── FLATS ──────────────────────────────────────────────

  const allFlats = [];
  let tenantIndex = 0;

  for (const building of buildings) {
    const flatsPerFloor = building.totalFlats <= 25 ? 5 : 6;
    const totalFloors = Math.ceil(building.totalFlats / flatsPerFloor);

    for (let floor = 1; floor <= totalFloors; floor++) {
      const flatsOnFloor = Math.min(flatsPerFloor, building.totalFlats - (floor - 1) * flatsPerFloor);
      for (let unit = 1; unit <= flatsOnFloor; unit++) {
        const flatNumber = `${String.fromCharCode(64 + building.id)}-${floor}${String.fromCharCode(64 + unit)}`;
        const baseRent = 8000 + Math.floor(Math.random() * 7000);

        try {
          const flat = await prisma.flat.upsert({
            where: {
              buildingId_flatNumber: {
                buildingId: building.id,
                flatNumber,
              },
            },
            update: {},
            create: {
              buildingId: building.id,
              flatNumber,
              floor,
              status: tenantIndex < tenantUsers.length ? 'OCCUPIED' : 'VACANT',
              baseRent,
              electricityRate: 800 + Math.floor(Math.random() * 1200),
              waterBill: 300 + Math.floor(Math.random() * 400),
              gasBill: 500 + Math.floor(Math.random() * 500),
              garbageFee: 200,
              serviceCharge: 1000 + Math.floor(Math.random() * 1000),
              garageFee: Math.random() > 0.5 ? 1500 : 0,
              bedrooms: [2, 3, 3, 2][Math.floor(Math.random() * 4)],
              bathrooms: [1, 2, 2, 1][Math.floor(Math.random() * 4)],
              area: 800 + Math.floor(Math.random() * 600),
            },
          });

          allFlats.push(flat);

          // Create tenant and assign to flat
          if (tenantIndex < tenantUsers.length) {
            await prisma.tenant.upsert({
              where: { userId: tenantUsers[tenantIndex].id },
              update: { flatId: flat.id },
              create: {
                userId: tenantUsers[tenantIndex].id,
                flatId: flat.id,
                leaseStart: new Date('2025-01-01'),
                leaseEnd: new Date('2026-12-31'),
                emergencyContact: 'Emergency Contact',
                emergencyPhone: `0180000${String(tenantIndex).padStart(4, '0')}`,
                moveInDate: new Date('2025-01-15'),
              },
            });
            tenantIndex++;
          }
        } catch (e) {
          // Skip duplicate flat numbers
        }
      }
    }
  }
  console.log(`✅ ${allFlats.length} flats created, ${tenantIndex} tenants assigned`);

  // Mark remaining flats as TO_LET
  await prisma.flat.updateMany({
    where: { status: 'VACANT' },
    data: { status: 'TO_LET' },
  });

  // ── INVOICES ──────────────────────────────────────────

  const tenants = await prisma.tenant.findMany({
    where: { isActive: true, flatId: { not: null } },
    include: { flat: true },
  });

  // Generate invoices for the last 3 months
  const now = new Date();
  const months = [
    { month: now.getMonth() + 1, year: now.getFullYear() },
    { month: now.getMonth() === 0 ? 12 : now.getMonth(), year: now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear() },
    { month: now.getMonth() <= 1 ? (now.getMonth() === 0 ? 11 : 12) : now.getMonth() - 1, year: now.getMonth() <= 1 ? now.getFullYear() - 1 : now.getFullYear() },
  ];

  let invoiceCount = 0;
  for (const tenant of tenants) {
    if (!tenant.flat) continue;

    for (const { month, year } of months) {
      const flat = tenant.flat;
      const totalAmount = flat.baseRent + flat.electricityRate + flat.waterBill +
        flat.gasBill + flat.garbageFee + flat.serviceCharge + flat.garageFee;

      invoiceCount++;
      const invoiceNumber = `INV-${year}-${String(month).padStart(2, '0')}-${String(invoiceCount).padStart(4, '0')}`;

      const isPast = month !== now.getMonth() + 1 || year !== now.getFullYear();
      const statuses: Array<'PAID' | 'PARTIAL' | 'UNPAID' | 'OVERDUE'> = isPast
        ? ['PAID', 'PAID', 'PAID', 'PARTIAL', 'OVERDUE']
        : ['UNPAID', 'UNPAID', 'PARTIAL', 'PAID'];
      const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];

      let paidAmount = 0;
      if (randomStatus === 'PAID') paidAmount = totalAmount;
      else if (randomStatus === 'PARTIAL') paidAmount = Math.floor(totalAmount * 0.5);

      try {
        const invoice = await prisma.invoice.create({
          data: {
            invoiceNumber,
            tenantId: tenant.id,
            flatId: flat.id,
            month,
            year,
            baseRent: flat.baseRent,
            electricityBill: flat.electricityRate,
            waterBill: flat.waterBill,
            gasBill: flat.gasBill,
            garbageFee: flat.garbageFee,
            serviceCharge: flat.serviceCharge,
            garageFee: flat.garageFee,
            previousDues: 0,
            totalAmount,
            paidAmount,
            status: randomStatus,
            dueDate: new Date(year, month - 1, 10),
            paidAt: randomStatus === 'PAID' ? new Date(year, month - 1, 5 + Math.floor(Math.random() * 5)) : null,
          },
        });

        // Create payment records for paid/partial invoices
        if (paidAmount > 0) {
          const methods: Array<'BKASH' | 'NAGAD' | 'ROCKET' | 'CASH'> = ['BKASH', 'NAGAD', 'ROCKET', 'CASH'];
          await prisma.payment.create({
            data: {
              invoiceId: invoice.id,
              tenantId: tenant.id,
              amount: paidAmount,
              method: methods[Math.floor(Math.random() * methods.length)],
              status: 'SUCCESS',
              phoneNumber: `0171${String(Math.floor(Math.random() * 10000000)).padStart(7, '0')}`,
              paidAt: invoice.paidAt || new Date(year, month - 1, 7),
            },
          });
        }
      } catch (e) {
        // Skip duplicate invoices
      }
    }
  }
  console.log(`✅ ${invoiceCount} invoices created with payment records`);

  // ── MAINTENANCE TICKETS ────────────────────────────────

  const ticketData = [
    { category: 'PLUMBING' as const, description: 'Kitchen tap is leaking continuously. Water is dripping and causing damage to the cabinet below.', priority: 'HIGH' },
    { category: 'ELECTRICAL' as const, description: 'Bedroom light switch is not working. Tried replacing the bulb but the switch itself seems faulty.', priority: 'MEDIUM' },
    { category: 'CLEANING' as const, description: 'Stairway on 3rd floor needs deep cleaning. There are stains and the area smells musty.', priority: 'LOW' },
    { category: 'AC_REPAIR' as const, description: 'AC unit in the living room is making loud rattling noise and not cooling properly.', priority: 'HIGH' },
    { category: 'CARPENTRY' as const, description: 'Main door lock is jammed and difficult to open. Need urgent repair for security.', priority: 'URGENT' },
    { category: 'PAINTING' as const, description: 'Bathroom ceiling paint is peeling off due to moisture. Needs repainting.', priority: 'LOW' },
  ];

  const ticketStatuses: Array<'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED'> = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED'];

  for (let i = 0; i < Math.min(ticketData.length, tenants.length); i++) {
    const tenant = tenants[i];
    if (!tenant.flatId) continue;

    const statusIndex = i % ticketStatuses.length;
    const ticketStatus = ticketStatuses[statusIndex];

    await prisma.maintenanceTicket.create({
      data: {
        tenantId: tenant.id,
        flatId: tenant.flatId,
        category: ticketData[i].category,
        description: ticketData[i].description,
        priority: ticketData[i].priority,
        status: ticketStatus,
        assignedWorkerId: ['ASSIGNED', 'IN_PROGRESS', 'RESOLVED'].includes(ticketStatus) ? workers[i % workers.length].id : null,
        assignedAt: ['ASSIGNED', 'IN_PROGRESS', 'RESOLVED'].includes(ticketStatus) ? new Date() : null,
        resolvedAt: ticketStatus === 'RESOLVED' ? new Date() : null,
        completionNotes: ticketStatus === 'RESOLVED' ? 'Issue has been fixed successfully.' : null,
      },
    });
  }
  console.log('✅ Maintenance tickets created');

  // ── NOTIFICATIONS ──────────────────────────────────────

  await prisma.notification.create({
    data: {
      userId: owner.id,
      title: 'Welcome to Property Handling System',
      message: 'Your property management system is ready. You can manage buildings, tenants, billing, and more from your dashboard.',
      type: 'GENERAL',
    },
  });
  console.log('✅ Welcome notification created');

  console.log('\n🎉 Database seeding complete!\n');
  console.log('Login credentials (all accounts):');
  console.log('  Password: password123');
  console.log('  Owner:    owner@property.com');
  console.log('  Manager:  manager1@property.com');
  console.log('  Worker:   electrician@property.com');
  console.log('  Tenant:   tenant1@property.com');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
