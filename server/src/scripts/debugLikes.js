const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function debug() {
    const users = await prisma.user.findMany({ take: 5 });
    if (users.length === 0) { console.log("NO USERS FOUND"); return; }

    const targetUser = users[0];
    const userId = targetUser.id;

    console.log(`\nDEBUGGING FOR USER: ${targetUser.username} (${userId})`);

    const userLikes = await prisma.like.findMany({
        where: { userId },
        include: { post: true }
    });

    console.log("USER LIKES COUNT:", userLikes.length);
    const likedPostIds = userLikes.map(l => l.postId);

    const freq = {};
    userLikes.forEach(l => {
        const cat = l.post.category;
        freq[cat] = (freq[cat] || 0) + 1;
    });

    const sortedCats = Object.entries(freq).sort((a, b) => b[1] - a[1]).map(e => e[0]);
    console.log("USER CATEGORY FREQS:", freq);
    console.log("SORTED CATEGORIES:", sortedCats);

    const primaryCat = sortedCats[0];

    if (primaryCat) {
        const totalInT1 = await prisma.post.count({ where: { category: primaryCat } });
        const commonInT1 = await prisma.post.count({
            where: {
                category: primaryCat,
                id: { in: likedPostIds }
            }
        });
        const eligibleInT1 = await prisma.post.count({
            where: {
                category: primaryCat,
                userId: { not: userId },
                id: { notIn: likedPostIds }
            }
        });

        console.log(`\n--- ANALYSIS FOR PRIORITY #1: ${primaryCat} ---`);
        console.log(`Total posts in this category: ${totalInT1}`);
        console.log(`User already liked: ${commonInT1}`);
        console.log(`ELIGIBLE NEW SUGGESTIONS: ${eligibleInT1}`);

        if (eligibleInT1 === 0) {
            console.log("WARNING: T1 is exhausted. Fallback to T2/T3 will happen.");
        }
    } else {
        console.log("USER HAS NO FAV CATEGORY. Defaulting to general feed.");
    }
}

debug().finally(() => prisma.$disconnect());
