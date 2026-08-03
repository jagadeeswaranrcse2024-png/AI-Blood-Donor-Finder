const exportRouter = require("../routes/exportRoutes");

describe("export routes", () => {
  test("registers search history and donor export routes", () => {
    const paths = exportRouter.stack
      .filter((layer) => layer.route)
      .map((layer) => layer.route.path);

    expect(paths).toEqual(
      expect.arrayContaining(["/search-history", "/donors"]),
    );
  });
});
