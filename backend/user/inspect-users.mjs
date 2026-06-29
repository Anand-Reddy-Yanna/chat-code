import { User } from './dist/model/User.js';

const users = await User.find({ email: { $in: ['demo.user1@example.com', 'demo.user2@example.com'] } }).lean();
console.log(JSON.stringify(users, null, 2));
