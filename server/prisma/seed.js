const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
    // Create a test user
    const hashedPassword = await bcrypt.hash('password123', 10);

    const user = await prisma.user.upsert({
        where: { email: 'test@evehive.com' },
        update: {},
        create: {
            email: 'test@evehive.com',
            username: 'eventmaster',
            password: hashedPassword,
            bio: 'Lover of culturals and concerts!',
        },
    });

    console.log('User created:', user.username);

    // Create some posts
    const posts = [
        {
            caption: 'Incredible concert last night! #music #concert',
            mediaUrl: 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1000&q=80',
            mediaType: 'IMAGE',
            category: 'CONCERT',
            location: 'Stadium Arena',
            userId: user.id
        },
        {
            caption: 'College Cultural Fest 2025 is here! 🎓🎉',
            mediaUrl: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=1000&q=80',
            mediaType: 'IMAGE',
            category: 'COLLEGE_EVENT',
            location: 'Main Auditorium',
            userId: user.id
        },
        {
            caption: 'Folk Dance at the Local Festival!',
            mediaUrl: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1000&q=80',
            mediaType: 'IMAGE',
            category: 'LOCAL_FESTIVAL',
            location: 'Town Square',
            userId: user.id
        }
    ];

    for (const postData of posts) {
        await prisma.post.create({
            data: postData
        });
    }

    console.log('Seed data created successfully!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
