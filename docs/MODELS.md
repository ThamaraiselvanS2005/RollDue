# Vision and third-party notices

The main app uses the local WebAssembly build of ONNX Runtime Web. Both builds include the detector and runtime. The optional Enable name suggestions action requests one fixed model from media.githubusercontent.com after confirmation. The host sees a network request and IP address. The app omits cookies and referrer and checks byte length and SHA-256 before saving. Local file installation avoids this request.

| Component | Source | Notes |
|---|---|---|
| YuNet 2023mar | [OpenCV Zoo detector](https://github.com/opencv/opencv_zoo/tree/main/models/face_detection_yunet) | MIT license in public/models/face_detection_yunet.txt. Included. SHA-256 8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4 |
| SFace 2021dec | [OpenCV Zoo recogniser](https://github.com/opencv/opencv_zoo/tree/main/models/face_recognition_sface) | Directory carries Apache 2.0. Weights excluded. SHA-256 0ba9fbfa01b5270c96627c4ef784da859931e02f04419c829e83484087c34e79 |
| ONNX Runtime | [Microsoft](https://github.com/microsoft/onnxruntime) | MIT. See docs/licenses and upstream [third-party notices](https://github.com/microsoft/onnxruntime/blob/main/ThirdPartyNotices.txt). |

[OpenCV Zoo issue 318](https://github.com/opencv/opencv_zoo/issues/318) discusses training provenance for the related quantised SFace model. It does not establish a restriction on this particular file. The directory licence alone does not settle all rights for every use. Review the intended use before supplying or redistributing any weights.

## Local setup

1. Run the complete build in Chrome on localhost or HTTPS. Choose an event, add an adult participant and select a clear solo profile photo with their permission.
2. If authorised, choose Enable name suggestions in Face review, or obtain the actual 38,696,353-byte face_recognition_sface_2021dec.onnx file from the linked Zoo folder. A Git LFS pointer or alternate model will fail verification.
3. In Check → Smart review → Face review, install the file via Use a local model file if needed, select adults and confirm consent. The file persists in IndexedDB on this origin. Run detection alone with nobody selected. Never scan a batch containing minors or anyone who has not agreed. Use manual review instead.
4. Review the suggested names in each picture. Unknown faces get no identity. Bulk confirmation requires you to review the suggested names and retains the uncertainty flag for additional people. Confirm exact counts separately.
5. To withdraw, cancel any active scan and use Withdraw and clear results. This removes event profiles, stored detections, suggestions and tags with recorded assisted provenance. Old manual confirmations may lack provenance and need review. Mark a person Not participating to clear their tags, profile, affected confirmations and scan results. Delete related source images and exported copies separately if needed. Removing the model does not clear prior decisions. Manual decisions are retained until edited.

## Method and limitations

YuNet uses BGR input on a 640 square canvas with padding. Strides 8, 16 and 32 yield box proposals and five landmarks. A score above 0.82 and overlap suppression at 0.30 select faces. SFace uses a five-point fit to a 112 square RGB crop. The 128 values are normalised. A cosine match above 0.50 with a margin above 0.08 over the runner-up becomes a candidate. These are engineering thresholds, not probabilities or validated accuracy claims. Enrolment requires a single detected face with a shortest side of at least 75 detection pixels and confidence at least 0.90. Temporary vectors are discarded after the operation. An event stores local images and optionally counts and candidate IDs. It has no persistent vector index.

Small faces, pose, occlusions, glasses, motion, illumination and lookalikes can all cause errors. No diverse consented evaluation set was provided. Positive match accuracy, false-positive and false-negative rates and demographic performance remain unverified. Decline to use this as an identity proof. Do not enable destructive actions based on a suggestion.

## Dependencies

The original application code and vector illustrations use MIT. React, React DOM, Scheduler, idb, exifr and fflate use their supplied permissive licences. Lucide icons include ISC and MIT terms. Nunito is bundled under the SIL Open Font License. Texts are in docs/licenses. The lockfile records resolved versions, integrity and dependency licences. Development tools and the browser binary are not bundled.
