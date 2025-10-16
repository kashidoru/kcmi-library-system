/*
 Inserts three sample PENDING users (2 STUDENT, 1 TEACHER) without Excel.
 Usage:
   node scripts/seed-pending-three.js
*/

const { PrismaClient } = require('@prisma/client');

async function main() {
	const prisma = new PrismaClient();
	try {
		const samples = [
			{
				firstName: 'Jasmine',
				lastName: 'Bautista',
				email: 'S002@seed.local',
				role: 'STUDENT',
				status: 'PENDING',
				idNumber: 'S002',
				academicLevelType: 'college',
				course: 'BSBA',
				gradeLevel: '2nd Year',
			},
			{
				firstName: 'John',
				lastName: 'Navarro',
				email: 'S003@seed.local',
				role: 'STUDENT',
				status: 'PENDING',
				idNumber: 'S003',
				academicLevelType: 'college',
				course: 'BSED',
				gradeLevel: '1st Year',
			},
			{
				firstName: 'Marco',
				lastName: 'Ramos',
				email: 'T016@seed.local',
				role: 'TEACHER',
				status: 'PENDING',
				idNumber: 'T016',
				department: 'Science',
			},
		];

		let created = 0;
		for (const u of samples) {
			const exists = await prisma.user.findUnique({ where: { email: u.email } });
			if (exists) continue;
			await prisma.user.create({
				data: {
					id: `user_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,
					firstName: u.firstName,
					lastName: u.lastName,
					email: u.email,
					role: u.role,
					status: u.status,
					idNumber: u.idNumber,
					academicLevelType: u.academicLevelType || undefined,
					gradeLevel: u.gradeLevel || undefined,
					course: u.course || undefined,
					department: u.department || undefined,
					dateCreated: new Date(),
				},
			});
			created++;
		}
		console.log(`Inserted ${created} sample pending users.`);
	} catch (e) {
		console.error('Seeding three users failed:', e);
		process.exit(1);
	} finally {
		await prisma.$disconnect();
	}
}

main();
