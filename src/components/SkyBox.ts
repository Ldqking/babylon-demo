import { Scene, MeshBuilder, StandardMaterial, CubeTexture, Color3, Texture } from '@babylonjs/core';

export class SkyBox {
    constructor(scene: Scene) {
        const skybox = MeshBuilder.CreateBox("skyBox", { size: 1000.0 }, scene);
        const skyboxMaterial = new StandardMaterial("skyBox", scene);
        skyboxMaterial.backFaceCulling = false;
        
        // 修正贴图路径，确保从 public 文件夹开始的完整路径
        skyboxMaterial.reflectionTexture = new CubeTexture("/skybox/", scene, null, undefined, [
            "px.png", "nx.png",
            "py.png", "ny.png",
            "pz.png", "nz.png"
        ]);
        
        // 确保使用正确的材质设置
        skyboxMaterial.reflectionTexture.coordinatesMode = Texture.SKYBOX_MODE;
        skyboxMaterial.disableLighting = true;
        skyboxMaterial.diffuseColor = new Color3(0, 0, 0);
        skyboxMaterial.specularColor = new Color3(0, 0, 0);
        
        skybox.material = skyboxMaterial;
        skybox.infiniteDistance = true;
    }
}