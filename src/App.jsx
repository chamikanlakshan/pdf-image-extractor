
import { useState, useEffect } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { Button, Image, Switch , Box, Flex, Center, CloseButton, VStack, Text, HStack  } from "@chakra-ui/react"
import { LuImageDown, LuUpload } from "react-icons/lu"


pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;


function App() {

  const [images, setImages] = useState([])
  const [mode, setMode] = useState("images")
  const [pdfDoc, setPdfDoc] = useState(null)

  async function handleFileChange(event) {
  const file = event.target.files[0]
  if (!file) return;
  const buffer = await file.arrayBuffer()
  const pdfData = new Uint8Array(buffer)
  const loadedPdf = await pdfjsLib.getDocument({ data: pdfData }).promise
  setPdfDoc(loadedPdf)
  event.target.value = ""


}

      useEffect (() =>{
        if (!pdfDoc) return;

        async function processPdf() {
         setImages([])
        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
        const page = await pdfDoc.getPage(pageNum)
        if (mode === "pages") {
        const viewport = page.getViewport({ scale: 2 })
        const canvas = document.createElement("canvas")
        canvas.width = viewport.width
        canvas.height = viewport.height
        const ctx = canvas.getContext("2d")
        await page.render({ canvasContext: ctx, viewport }).promise
        canvas.toBlob((blob) => {
        const imageUrl = URL.createObjectURL(blob)
        setImages ((prev) => [...prev, imageUrl]
        )})
        }
        else {
                  const operatorList = await page.getOperatorList()
        for (let i = 0; i < operatorList.fnArray.length; i++) {
          if (operatorList.fnArray[i] === pdfjsLib.OPS.paintImageXObject || operatorList.fnArray[i] === pdfjsLib.OPS.paintJpegXObject) {
            console.log(operatorList.argsArray[i][0])
            const imgName = operatorList.argsArray[i][0]
            page.objs.get(imgName, (img) => {
            const canvas = document.createElement("canvas")
            canvas.width = img.width
            canvas.height = img.height
            console.log(img)
            const ctx =canvas.getContext("2d")
            ctx.drawImage(img.bitmap, 0, 0)
            canvas.toBlob((blob) => {
            const imageUrl = URL.createObjectURL(blob)
            setImages ((prev) => [...prev, imageUrl]
              )})
            })}
          }}
        }}
    processPdf();
    }, [pdfDoc, mode]);

    return (
    <>
    <input type="file" id="pdf" name="file" accept=".pdf" multiple onChange={handleFileChange} style={{ display: "none" }}/>
    {!pdfDoc ? (
    <Flex directions="columnn" justify="center" align="center" minH="100vh" w="100%">
    <Center>
    <Box
    as="label"
    htmlFor="pdf"
    w="100%"
    p={100}
    maxW="500px"
    shadow="xl"
    borderWidth="1px"
    borderStyle="solid"
    borderColor="black.800"
    borderRadius="2xl"
    textAlign="center"
    cursor="pointer"
    _hover={{ borderColor: "blue.300", bg: "blue.30", shadow:"3xl", animationName:"scale-in", animationDuration:"2s" }}>
    <VStack>
    <LuUpload color="blue"/><Text fontWeight="semibold">Click to upload a PDF</Text>
    <Text fontSize="sm" color="gray.500">Supports multi-page PDF files</Text>
    </VStack>
    </Box>
      </Center> </Flex> ) : (
       <>
       <Flex direction="column" minH="100vh" w="100%" maxW="1200px" mx="auto" p={8}>
        <Center>
        <HStack postion="realtive" justify="center">
          <Text
          fontWeight = "semiBold"
          color = {mode === "images" ? "blue.600" : "black"}
          cursor="pointer"
          onClick={() => setMode("images")}>
            Images
          </Text>
          <Switch.Root
          checked = {mode === "pages"}
          onCheckedChange={(e) => setMode(e.checked ? "pages" : "images")}>
          <Switch.HiddenInput />
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
          <Switch.Label />
         </Switch.Root>
          <Text fontWeight = "semiBold"
          color = {mode === "pages" ? "blue.600" : "black"}
          cursor="pointer"
          onClick={() => setMode("pages")}>
            Pages
          </Text>
     {/* <select name="images" id="Images" value={mode} onChange={(e) => setMode(e.target.value)}>
      <option value="images">Images</option>
      <option value="pages">Pages</option>
      </select> */}
      <CloseButton position="absolute" right={7} size="xs" rounded="full"
      variant="subtle" color="white" bg="blue.600" ml="auto" onClick={() => { setPdfDoc(null); setImages([]); }}/>
      </HStack >
      </Center>
      <Flex flex="1" wrap="wrap" justify="center" align="center" alignContent="center">
          {images.map((url, index) => (
            <Box key={url} 
            shadow="lg"
            borderWidth="1px" borderRadius="md" p={3}>
            <Image mx="auto" src={url} fit="contain" w="100%" maxH="260px" mb={3}/>
            <Button fontWeight="semiBold" color="blue.600" w="100%" variant="outline"
            _before={{
            content: '""',
            position: "absolute",
            top: 0,
            left: "-100%",
            w: "100%",
            h: "100%",
            color: "white",
            bgImage: "linear-gradient(120deg, transparent, rgba(255,255,255,0.4), transparent)",
            transition: "left 1s ease",
          }}
          _hover={{
            color: "white",
            bg: "blue.600",
            _before: { left: "100%" },
          }}>
            <LuImageDown/>
            <a href={url} download={`image-${index + 1}.png`}>
            Download
            </a>
            </Button>
            </Box>))}
          </Flex>
          </Flex>
      </> 
      )} 
    </>
    )
}

export default App
