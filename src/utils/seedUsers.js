import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";

const usersToSeed = [
    { email: "user@speccon.co.za", password: "Speccon" },
    { email: "hein@speccon.co.za", password: "Speccon" },
    { email: "kobus@speccon.co.za", password: "Speccon" }
];

export const seedUsers = async () => {
    const auth = getAuth();
    const results = [];

    for (const user of usersToSeed) {
        try {
            await createUserWithEmailAndPassword(auth, user.email, user.password);
            results.push(`✅ Created ${user.email}`);
        } catch (error) {
            if (error.code === 'auth/email-already-in-use') {
                results.push(`ℹ️ ${user.email} already exists`);
            } else {
                results.push(`❌ Failed ${user.email}: ${error.message}`);
            }
        }
    }
    return results;
};
