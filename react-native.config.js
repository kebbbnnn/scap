module.exports = {
    dependency: {
        platforms: {
            windows: {
                sourceDir: 'windows',
                solutionFile: 'ReactNativeScap.sln',
                projects: [
                    {
                        projectFile: 'ReactNativeScap.vcxproj',
                        directDependency: true,
                    },
                ],
            },
        },
    },
};
