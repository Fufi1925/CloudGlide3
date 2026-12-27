import { viteStaticCopy } from "vite-plugin-static-copy";
import { cloudglidePath } from "@cloudglide3/cloudglide/path";
import { controllerPath } from "@cloudglide3/cloudglide-controller/path";

export default {
	plugins: [
		viteStaticCopy({
			structured: false,
			targets: [
				{
					src: cloudglidePath + "/*",
					dest: "cloudglide",
				},
				{
					src: controllerPath + "/*",
					dest: "controller",
				},
			],
			watch: {
				reloadPageOnChange: true,
			},
		}),
	],
};
