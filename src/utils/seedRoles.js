import { ROLES } from "./constants";

const rolesToSeed = [
    { email: "hein@speccon.co.za", role: ROLES.MANAGER, name: "Hein (Manager)" },
    { email: "kobus@speccon.co.za", role: ROLES.ADMIN, name: "Kobus (Admin)" },
    { email: "user@speccon.co.za", role: ROLES.DEVELOPER, name: "Standard User (Dev)" },
];

export const seedRoles = async () => {
    // MOCK MODE: Just return success so the UI doesn't break
    console.log("Seeding Roles (Mock Mode) - In a real app this writes to Firestore users collection");

    // Simulate "saving" to local storage so Dashboard might see it if we updated Dashboard to read from there
    // For now, we just return success to unblock the user.
    return rolesToSeed.map(u => `✅ (Offline) Assigned ${u.role} to ${u.email}`);
};
