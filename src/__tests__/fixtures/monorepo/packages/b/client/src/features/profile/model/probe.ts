import { loadUser } from "~/entities/user";
import "~/entities/user/model/private";
export { loadUser } from "../../../entities/user/model/private";

loadUser();
await loadUser();
