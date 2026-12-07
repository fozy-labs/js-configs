import config from "./index.js";
import importOrder from "./fsd-order.json" with { type: "json" };

export default { ...config, importOrder };
