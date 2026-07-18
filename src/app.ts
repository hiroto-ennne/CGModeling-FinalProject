import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { ParametricGeometry } from "three/addons/geometries/ParametricGeometry.js";
import { createNoise2D } from 'simplex-noise';
import * as TWEEN from "@tweenjs/tween.js";

class ThreeJSContainer {
    private scene!: THREE.Scene;
    private perlin!: THREE.Group;
    private light!: THREE.Light;
    private light2!: THREE.Light;

    constructor() {

    }

    public createRendererDOM = (width: number, height: number, cameraPos: THREE.Vector3) => {
        const renderer = new THREE.WebGLRenderer();
        renderer.setSize(width, height);
        renderer.setClearColor(new THREE.Color(0x495ed));
        renderer.shadowMap.enabled = true;

        const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
        camera.position.copy(cameraPos);
        camera.lookAt(new THREE.Vector3(0, 0, 0));

        const orbitControls = new OrbitControls(camera, renderer.domElement);

        this.createScene();

        const render: FrameRequestCallback = (_time) => {
            orbitControls.update();

            renderer.render(this.scene, camera);
            requestAnimationFrame(render);
        }
        requestAnimationFrame(render);

        renderer.domElement.style.cssFloat = "left";
        renderer.domElement.style.margin = "10px";
        return renderer.domElement;
    }

    private createScene = () => {
        this.scene = new THREE.Scene();

        //海
        const noise2D = createNoise2D();

        const myPerlin = (u: number, v: number, target: THREE.Vector3) => {
            const r = 100;
            const x = u * r - r / 2;
            const z = v * r - r / 2;
            const scale = 0.08;
            const y = noise2D(scale * x, scale * z) * 3;
            target.set(x, y, z);
        }

        const paramGeometry3 = new ParametricGeometry(myPerlin, 50, 50);
        const paramMaterial3 = new THREE.MeshPhongMaterial({ color: 0x0000cd, side: THREE.DoubleSide, flatShading: true });

        this.perlin = new THREE.Group();
        this.perlin.add(new THREE.Mesh(paramGeometry3, paramMaterial3));

        this.scene.add(this.perlin);

        //魚(胴体)
        const points: THREE.Vector2[] = [];

        const pointNum = 10;
        const width = 3.0;
        const height = 4.5;
        for (let i = 0; i < pointNum; ++i) {
            points.push(new THREE.Vector2(width * (Math.cos(Math.PI * i / (pointNum - 1) - Math.PI / 2)),
                height * (Math.sin(Math.PI * i / (pointNum - 1) - Math.PI / 2))));
        }

        const latheGeometry = new THREE.LatheGeometry(points, 64);

        const latheMaterial = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
        const latheMesh = new THREE.Mesh(latheGeometry, latheMaterial);
        latheMesh.rotation.z = Math.PI / 2;
        latheMesh.position.set(0, 1, 0);
        this.scene.add(latheMesh);

        //魚(目)
        const sphereGeometry: THREE.BufferGeometry = new THREE.SphereGeometry(0.5);
        const sphereMaterial: THREE.Material = new THREE.MeshLambertMaterial({ color: 0x000000 });

        const sphere1: THREE.Mesh = new THREE.Mesh(sphereGeometry, sphereMaterial);
        sphere1.position.y = 3.0;
        sphere1.position.x = -2.0;
        sphere1.position.z = 1.5;

        const sphere2: THREE.Mesh = new THREE.Mesh(sphereGeometry, sphereMaterial);
        sphere2.position.y = 3.0;
        sphere2.position.x = -2.0;
        sphere2.position.z = -1.5;

        this.scene.add(sphere1);
        this.scene.add(sphere2);

        //魚(しっぽ)
        const drawShape = () => {
            const shape = new THREE.Shape();

            shape.moveTo(1, 3);
            shape.lineTo(1, -3);
            shape.lineTo(-1, -1);
            shape.lineTo(-1, 1);
            return shape;
        }

        const extrudeSettings = {
            steps: 2,
            depth: 1,
            bevelEnabled: false,
            bevelThickness: 4,
            bevelSize: 2,
            bevelSegments: 3
        };

        const shapeGeometry = new THREE.ExtrudeGeometry(drawShape(), extrudeSettings);
        const meshMaterial = new THREE.MeshPhongMaterial({ color: 0x00ffff, side: THREE.DoubleSide, flatShading: true });
        const mesh = new THREE.Mesh(shapeGeometry, meshMaterial);
        const tail = new THREE.Group();
        tail.position.set(4.5, 1, 0);
        tail.add(mesh);
        this.scene.add(tail);

        const tweeninfo = { angle: - Math.PI / 6 };
        let updateTailangel = () => {
            tail.rotation.y = tweeninfo.angle;
        }
        const tweenTailStart = new TWEEN.Tween(tweeninfo).to({ angle: Math.PI / 6 }, 100).easing(TWEEN.Easing.Elastic.Out).onUpdate(updateTailangel);
        const tweenTailEnd = new TWEEN.Tween(tweeninfo).to({ angle: -Math.PI / 6 }, 100).easing(TWEEN.Easing.Elastic.Out).onUpdate(updateTailangel);

        tweenTailStart.chain(tweenTailEnd);
        tweenTailEnd.chain(tweenTailStart);

        const group = new TWEEN.Group();
        group.add(tweenTailStart);
        group.add(tweenTailEnd);
        tweenTailStart.start();

        //ライト
        this.light = new THREE.DirectionalLight(0xffffff, 4);
        const lvec = new THREE.Vector3(1, 1, 1).normalize();
        this.light.position.set(lvec.x, lvec.y, lvec.z);
        this.scene.add(this.light);

        this.light2 = new THREE.DirectionalLight(0xffffff, 5);
        const lvec2 = new THREE.Vector3(1, 1, -1).normalize();
        this.light2.position.set(lvec2.x, lvec2.y, lvec2.z);
        this.scene.add(this.light2);

        const update: FrameRequestCallback = (_time) => {

            const position = paramGeometry3.attributes.position;  //生成AIを使って波を動かす部分を教えてもらった
            const time = _time * 0.001;

            for (let i = 0; i < position.count; i++) {
                const x = position.getX(i);
                const z = position.getZ(i);
                const y = noise2D(0.08 * x + time, 0.08 * z) * 3;
                position.setY(i, y);
            }

            position.needsUpdate = true;
            paramGeometry3.computeVertexNormals();　//ここまで

            requestAnimationFrame(update);
            group.update(_time);
        }
        requestAnimationFrame(update);
    }
}

window.addEventListener("DOMContentLoaded", init);

function init() {
    const container = new ThreeJSContainer();

    const viewport = container.createRendererDOM(640, 480, new THREE.Vector3(0, 15, 30));
    document.body.appendChild(viewport);
}
